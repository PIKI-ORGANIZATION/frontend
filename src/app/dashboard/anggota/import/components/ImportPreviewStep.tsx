"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Loader2,
  Play,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { dashboardInputClass } from "@/components/dashboard/ui/dashboard-primitives";
import {
  ActivationMode,
  downloadImportErrorReport,
  ImportPreviewData,
  useExecuteImportBatch,
} from "@/hooks/api/useMemberImport";
import { cn } from "@/lib/utils";

interface ImportPreviewStepProps {
  preview: ImportPreviewData;
  onBack: () => void;
  onStarted: (batchId: string) => void;
}

type FilterMode = "ALL" | "VALID" | "ERROR";

export function ImportPreviewStep({
  preview,
  onBack,
  onStarted,
}: ImportPreviewStepProps) {
  const [filterMode, setFilterMode] = useState<FilterMode>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [activationMode, setActivationMode] =
    useState<ActivationMode>("DIRECT_ACTIVE");
  const [skipInvalid, setSkipInvalid] = useState(true);
  const [sendEmail, setSendEmail] = useState(false);
  const [downloadingError, setDownloadingError] = useState(false);

  const executeMutation = useExecuteImportBatch();

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return preview.rows.filter((row) => {
      if (filterMode === "VALID" && row.status !== "VALID") return false;
      if (filterMode === "ERROR" && row.status !== "ERROR") return false;
      if (!q) return true;
      return (
        row.namaLengkap.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.dpc.toLowerCase().includes(q) ||
        (row.resolvedDpd || "").toLowerCase().includes(q) ||
        row.errors.some((e) => e.toLowerCase().includes(q))
      );
    });
  }, [preview.rows, filterMode, searchTerm]);

  const canExecute =
    preview.summary.valid > 0 &&
    (skipInvalid || preview.summary.invalid === 0) &&
    !executeMutation.isPending;

  const handleDownloadErrors = async () => {
    try {
      setDownloadingError(true);
      await downloadImportErrorReport(preview.previewToken);
      toast.success("Laporan baris bermasalah berhasil diunduh.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengunduh laporan error.",
      );
    } finally {
      setDownloadingError(false);
    }
  };

  const handleExecute = async () => {
    try {
      const res = await executeMutation.mutateAsync({
        previewToken: preview.previewToken,
        activationMode,
        skipInvalid,
        sendEmail,
      });
      toast.success("Proses import dimulai di latar belakang.");
      onStarted(res.batchId);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memulai proses import.",
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Ringkasan Validasi Dry-Run */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Total Baris Dibaca",
            value: preview.summary.total,
            tone: "text-foreground",
          },
          {
            label: "Siap Diimport (Valid)",
            value: preview.summary.valid,
            tone: "text-emerald-600 dark:text-emerald-400",
          },
          {
            label: "Perlu Perbaikan",
            value: preview.summary.invalid,
            tone:
              preview.summary.invalid > 0
                ? "text-destructive"
                : "text-muted-foreground",
          },
          {
            label: "Duplikat Email",
            value: preview.summary.duplicateEmail,
            tone:
              preview.summary.duplicateEmail > 0
                ? "text-amber-600 dark:text-amber-400"
                : "text-muted-foreground",
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-2xl bg-card p-4 border border-black/[0.04] dark:border-transparent"
          >
            <dt className="text-xs text-muted-foreground">{metric.label}</dt>
            <dd
              className={cn(
                "mt-1 font-mono text-2xl font-semibold tabular-nums",
                metric.tone,
              )}
            >
              {metric.value.toLocaleString("id-ID")}
            </dd>
          </div>
        ))}
      </dl>

      {/* 2. Tabel Pratinjau Baris */}
      <section className="overflow-hidden rounded-2xl bg-card border border-black/[0.04] dark:border-transparent">
        <div className="flex flex-col gap-3 border-b border-border/50 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Pill Filter Tabs */}
          <div className="inline-flex w-fit items-center gap-1 rounded-full bg-dashboard-surface p-1 dark:bg-muted/50">
            {(
              [
                { key: "ALL", label: "Semua", count: preview.summary.total },
                { key: "VALID", label: "Valid", count: preview.summary.valid },
                {
                  key: "ERROR",
                  label: "Bermasalah",
                  count: preview.summary.invalid,
                },
              ] as const
            ).map((tab) => {
              const active = filterMode === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterMode(tab.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{tab.label}</span>
                  <kbd
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums",
                      active
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-card text-muted-foreground dark:bg-background/60",
                    )}
                  >
                    {tab.count}
                  </kbd>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama, email, wilayah..."
                className={cn(dashboardInputClass, "h-9 pl-9 text-[13px]")}
              />
            </div>

            {preview.summary.invalid > 0 && (
              <Button
                type="button"
                variant="ghost"
                disabled={downloadingError}
                onClick={handleDownloadErrors}
                className="h-9 gap-1.5 rounded-full bg-destructive/10 px-3.5 text-[13px] font-medium text-destructive hover:bg-destructive/15 cursor-pointer"
              >
                {downloadingError ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Unduh Laporan Error
              </Button>
            )}
          </div>
        </div>

        <div className="max-h-[420px] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-card">
              <TableRow className="border-b border-border/50 hover:bg-transparent">
                <TableHead className="w-16 text-xs">Baris</TableHead>
                <TableHead className="text-xs">Anggota & Kontak</TableHead>
                <TableHead className="text-xs">Wilayah DPC / DPD</TableHead>
                <TableHead className="text-xs">Pendidikan & Profesi</TableHead>
                <TableHead className="w-32 text-xs">Status</TableHead>
                <TableHead className="min-w-[240px] text-xs">
                  Keterangan Validasi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-10 text-center text-[13px] text-muted-foreground"
                  >
                    Tidak ada baris yang cocok dengan filter saat ini.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRows.slice(0, 200).map((row) => (
                  <TableRow
                    key={`${row.rowNumber}-${row.email}`}
                    className={cn(
                      "border-b border-border/40",
                      row.status === "ERROR" && "bg-destructive/[0.03]",
                    )}
                  >
                    <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                      #{row.rowNumber}
                    </TableCell>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-foreground">
                          {row.namaLengkap || "-"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate max-w-[240px]">
                          {row.email || "-"}
                          {row.normalizedNoWa ? ` · ${row.normalizedNoWa}` : ""}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-foreground">
                          {row.resolvedDpc || row.dpc || "-"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {row.resolvedDpd
                            ? `DPD ${row.resolvedDpd}`
                            : "Belum cocok master"}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs text-foreground">
                        <p className="font-medium">
                          {row.normalizedPendidikan ||
                            row.tingkatPendidikan ||
                            "-"}
                        </p>
                        <p className="text-muted-foreground truncate max-w-[200px]">
                          {[row.bidangProfesi, row.pekerjaan]
                            .filter(Boolean)
                            .join(" · ") || "-"}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusDotPill
                        label={row.status === "VALID" ? "Valid" : "Error"}
                        tone={row.status === "VALID" ? "positive" : "danger"}
                      />
                    </TableCell>
                    <TableCell className="text-xs">
                      {row.status === "VALID" ? (
                        <span className="text-muted-foreground">
                          Siap dibuat (Registrasi + Akun)
                          {row.customNoKta
                            ? ` · KTA ${row.customNoKta}`
                            : ""}
                        </span>
                      ) : (
                        <ul className="space-y-0.5 text-destructive">
                          {row.errors.map((err, i) => (
                            <li key={i}>• {err}</li>
                          ))}
                        </ul>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {filteredRows.length > 200 && (
          <div className="border-t border-border/50 px-5 py-2.5 text-xs text-muted-foreground">
            Menampilkan 200 baris pertama dari{" "}
            <span className="font-mono tabular-nums font-medium">
              {filteredRows.length.toLocaleString("id-ID")}
            </span>{" "}
            baris hasil filter. Seluruh baris valid tetap akan diproses saat
            eksekusi.
          </div>
        )}
      </section>

      {/* 3. Pengaturan Eksekusi & Tombol Konfirmasi */}
      <section className="rounded-2xl bg-card p-6 border border-black/[0.04] dark:border-transparent space-y-5">
        <div className="space-y-1">
          <h3 className="text-[15px] font-semibold text-foreground">
            Pengaturan Eksekusi Batch
          </h3>
          <p className="text-[13px] text-muted-foreground">
            Berkas: <span className="font-medium text-foreground">{preview.fileName}</span> ({preview.fileType})
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            {
              value: "DIRECT_ACTIVE" as const,
              title: "Langsung Aktif & Terbit No. KTA",
              desc: "Membuat Registrasi (Disetujui), Anggota Aktif, Akun Login, dan Nomor KTA sekaligus.",
            },
            {
              value: "PENDING_VERIFICATION" as const,
              title: "Masuk Antrean Verifikasi",
              desc: "Hanya membuat berkas Registrasi dengan status menunggu verifikasi DPC/DPD/DPP.",
            },
          ].map((opt) => {
            const active = activationMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setActivationMode(opt.value)}
                className={cn(
                  "rounded-2xl p-4 text-left transition-colors cursor-pointer",
                  active
                    ? "bg-primary/10 ring-1 ring-primary/40"
                    : "bg-dashboard-surface/80 hover:bg-muted/70 dark:bg-muted/35",
                )}
              >
                <p
                  className={cn(
                    "text-[13.5px] font-semibold",
                    active ? "text-primary" : "text-foreground",
                  )}
                >
                  {opt.title}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          {preview.summary.invalid > 0 && (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-dashboard-surface/80 px-4 py-3 dark:bg-muted/35">
              <Checkbox
                checked={skipInvalid}
                onCheckedChange={(v) => setSkipInvalid(Boolean(v))}
                className="mt-0.5"
              />
              <div className="space-y-0.5">
                <p className="text-[13.5px] font-medium text-foreground">
                  Lewati {preview.summary.invalid} baris bermasalah & impor yang
                  valid saja
                </p>
                <p className="text-xs text-muted-foreground">
                  Jika dimatikan, seluruh baris harus 100% valid sebelum dapat
                  dieksekusi.
                </p>
              </div>
            </label>
          )}

          {activationMode === "DIRECT_ACTIVE" && (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-dashboard-surface/80 px-4 py-3 dark:bg-muted/35">
              <Checkbox
                checked={sendEmail}
                onCheckedChange={(v) => setSendEmail(Boolean(v))}
                className="mt-0.5"
              />
              <div className="space-y-0.5">
                <p className="text-[13.5px] font-medium text-foreground">
                  Kirim email aktivasi & kredensial login ke anggota
                </p>
                <p className="text-xs text-muted-foreground">
                  Default nonaktif agar aman saat migrasi massal. Anda tetap
                  dapat mengunduh berkas kredensial sekali pakai setelah batch
                  selesai.
                </p>
              </div>
            </label>
          )}
        </div>

        {!skipInvalid && preview.summary.invalid > 0 && (
          <div className="flex items-center gap-2.5 rounded-xl bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Masih ada {preview.summary.invalid} baris bermasalah. Unduh
              laporan error untuk diperbaiki, atau aktifkan opsi lewati baris
              bermasalah.
            </span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 border-t border-border/50 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            disabled={executeMutation.isPending}
            onClick={onBack}
            className="h-10 gap-2 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium hover:bg-muted dark:bg-muted/70 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Ganti Berkas
          </Button>

          <Button
            type="button"
            disabled={!canExecute}
            onClick={handleExecute}
            className="h-10 gap-2 rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
          >
            {executeMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            <span>
              Mulai Import ({preview.summary.valid.toLocaleString("id-ID")}{" "}
              Baris Valid)
            </span>
          </Button>
        </div>
      </section>
    </div>
  );
}
