"use client";

import React, { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  downloadBatchCredentials,
  useImportBatchStatus,
} from "@/hooks/api/useMemberImport";
import { cn } from "@/lib/utils";

interface ImportResultStepProps {
  batchId: string;
  onReset: () => void;
}

export function ImportResultStep({ batchId, onReset }: ImportResultStepProps) {
  const { data: batch, isLoading, refetch } = useImportBatchStatus(batchId);
  const [downloadingCreds, setDownloadingCreds] = useState(false);

  const isProcessing = !batch || batch.status === "PROCESSING";
  const isCompleted = batch?.status === "COMPLETED";
  const isFailed = batch?.status === "FAILED";

  const percent = batch?.progress?.percent ?? (isCompleted ? 100 : 12);
  const processed = batch?.progress?.processed ?? batch?.successCount ?? 0;
  const totalTarget =
    batch?.progress?.total ??
    Math.max(0, (batch?.totalRows ?? 0) - (batch?.skippedCount ?? 0));

  const handleDownloadCredentials = async () => {
    try {
      setDownloadingCreds(true);
      await downloadBatchCredentials(batchId);
      toast.success(
        "Berkas kredensial berhasil diunduh dan langsung dihapus dari server demi keamanan.",
      );
      await refetch();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal mengunduh berkas kredensial.",
      );
    } finally {
      setDownloadingCreds(false);
    }
  };

  return (
    <section className="rounded-2xl bg-card p-6 sm:p-8 border border-black/[0.04] dark:border-transparent space-y-6">
      {/* Header Status */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
              isProcessing && "bg-primary/12 text-primary",
              isCompleted &&
                "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
              isFailed && "bg-destructive/12 text-destructive",
            )}
          >
            {isProcessing ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : isCompleted ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : (
              <XCircle className="h-6 w-6" />
            )}
          </div>
          <div>
            <h2 className="text-[16px] font-semibold text-foreground">
              {isProcessing
                ? "Sedang Memproses Import Massal…"
                : isCompleted
                  ? "Import Massal Selesai"
                  : "Proses Import Gagal"}
            </h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              Batch{" "}
              <span className="font-mono text-xs text-foreground">
                {batchId.slice(0, 8)}
              </span>
              {batch?.fileName ? ` · ${batch.fileName}` : ""}
            </p>
          </div>
        </div>

        <StatusDotPill
          label={
            isProcessing ? "Memproses" : isCompleted ? "Selesai" : "Gagal"
          }
          tone={isProcessing ? "info" : isCompleted ? "positive" : "danger"}
        />
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {isLoading
              ? "Menghubungkan ke antrean pemrosesan..."
              : isProcessing
                ? `Memproses ${processed.toLocaleString("id-ID")} dari ${totalTarget.toLocaleString("id-ID")} baris valid`
                : "Pemrosesan seluruh baris selesai"}
          </span>
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {percent}%
          </span>
        </div>
        <progress
          value={percent}
          max={100}
          className="piki-progress h-2.5 w-full"
        />
      </div>

      {/* Ringkasan Angka */}
      {batch && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-dashboard-surface/80 p-4 dark:bg-muted/35">
            <dt className="text-xs text-muted-foreground">Total Berkas</dt>
            <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
              {batch.totalRows.toLocaleString("id-ID")}
            </dd>
          </div>
          <div className="rounded-2xl bg-dashboard-surface/80 p-4 dark:bg-muted/35">
            <dt className="text-xs text-muted-foreground">Berhasil Dibuat</dt>
            <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {batch.successCount.toLocaleString("id-ID")}
            </dd>
          </div>
          <div className="rounded-2xl bg-dashboard-surface/80 p-4 dark:bg-muted/35">
            <dt className="text-xs text-muted-foreground">Dilewati / Gagal</dt>
            <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-destructive">
              {batch.failedCount.toLocaleString("id-ID")}
            </dd>
          </div>
          <div className="rounded-2xl bg-dashboard-surface/80 p-4 dark:bg-muted/35">
            <dt className="text-xs text-muted-foreground">Mode Aktivasi</dt>
            <dd className="mt-1.5 text-[13px] font-medium text-foreground">
              {batch.activationMode === "DIRECT_ACTIVE"
                ? "KTA Aktif Langsung"
                : "Antrean Verifikasi"}
            </dd>
          </div>
        </dl>
      )}

      {/* One-Time Credentials Download Box */}
      {isCompleted && batch && batch.activationMode === "DIRECT_ACTIVE" && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-dashboard-surface/80 p-5 dark:bg-muted/35 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <KeyRound className="h-4.5 w-4.5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[14px] font-semibold text-foreground">
                Rekap Kredensial Sementara (.xlsx)
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {batch.credentialsAvailable
                  ? "Berisi No. KTA, Username, dan Password sementara. Demi keamanan, berkas hanya dapat diunduh satu kali dan otomatis terhapus setelah 30 menit."
                  : batch.credentialsDownloadedAt
                    ? "Berkas kredensial sudah pernah diunduh dan telah dihapus dari server demi keamanan."
                    : "Berkas kredensial sementara sudah kedaluwarsa atau tidak tersedia."}
              </p>
            </div>
          </div>

          {batch.credentialsAvailable && (
            <Button
              type="button"
              disabled={downloadingCreds}
              onClick={handleDownloadCredentials}
              className="h-10 shrink-0 gap-2 rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              {downloadingCreds ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Unduh Kredensial
            </Button>
          )}
        </div>
      )}

      {/* Runtime Errors (jika ada baris gagal saat penulisan DB) */}
      {batch?.errorSummary && batch.errorSummary.length > 0 && (
        <div className="rounded-2xl bg-destructive/[0.05] p-4 space-y-2">
          <p className="text-[13px] font-semibold text-destructive">
            Catatan Baris Gagal Saat Eksekusi ({batch.errorSummary.length})
          </p>
          <ul className="max-h-40 space-y-1 overflow-auto text-xs text-destructive/90">
            {batch.errorSummary.map((err, idx) => (
              <li key={idx}>
                <span className="font-mono">Baris #{err.rowNumber}</span> (
                {err.email}): {err.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Action Footer */}
      {!isProcessing && (
        <div className="flex flex-col-reverse gap-2.5 border-t border-border/50 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={onReset}
            className="h-10 gap-2 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium hover:bg-muted dark:bg-muted/70 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Import Berkas Lain
          </Button>

          {isCompleted && batch && batch.successCount > 0 && (
            <Button
              type="button"
              nativeButton={false}
              render={
                <Link
                  href={`/dashboard/anggota?importBatchId=${batchId}`}
                  className="inline-flex items-center gap-2"
                />
              }
              className="h-10 rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              <span>Lihat Anggota Batch Ini</span>
              <ExternalLink className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
