"use client";

import React, { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { toast } from "sonner";
import { Download, ExternalLink, FileSpreadsheet, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { SkeletonTableRows } from "@/components/ui/skeleton-presets";
import {
  downloadBatchCredentials,
  useImportBatchHistory,
} from "@/hooks/api/useMemberImport";

export function ImportHistoryTable() {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useImportBatchHistory({
    currentPage: page,
    pageSize,
  });

  const batches = data?.data ?? [];
  const pagination = data?.pagination;

  const handleDownloadCreds = async (batchId: string) => {
    try {
      setDownloadingId(batchId);
      await downloadBatchCredentials(batchId);
      toast.success("Berkas kredensial berhasil diunduh.");
      await refetch();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengunduh kredensial.",
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl bg-card border border-black/[0.04] dark:border-transparent">
      <div className="border-b border-border/50 px-5 py-4">
        <h2 className="text-[15px] font-semibold text-foreground">
          Riwayat Batch Import
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Jejak audit setiap unggahan massal Excel/CSV beserta pelaksana dan
          hasil pemrosesan.
        </p>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border/50 hover:bg-transparent">
              <TableHead className="text-xs">Berkas & Batch</TableHead>
              <TableHead className="text-xs">Pelaksana</TableHead>
              <TableHead className="text-xs">Hasil Baris</TableHead>
              <TableHead className="text-xs">Status</TableHead>
              <TableHead className="text-xs">Waktu</TableHead>
              <TableHead className="text-right text-xs">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <SkeletonTableRows columns={6} rows={4} />
            ) : batches.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-12 text-center text-[13px] text-muted-foreground"
                >
                  Belum ada riwayat import massal.
                </TableCell>
              </TableRow>
            ) : (
              batches.map((b) => (
                <TableRow key={b.id} className="border-b border-border/40">
                  <TableCell>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileSpreadsheet className="h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="truncate max-w-[240px] text-[13.5px] font-medium text-foreground">
                          {b.fileName}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {b.fileType} · #{b.id.slice(0, 8)}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-[13px] text-muted-foreground">
                    {b.uploadedBy?.username || b.uploadedBy?.email || "-"}
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {b.successCount} berhasil
                    </span>
                    <span className="mx-1.5 text-border">·</span>
                    <span className="text-muted-foreground">
                      {b.failedCount} gagal / {b.totalRows} total
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusDotPill
                      label={
                        b.status === "COMPLETED"
                          ? "Selesai"
                          : b.status === "PROCESSING"
                            ? "Memproses"
                            : "Gagal"
                      }
                      tone={
                        b.status === "COMPLETED"
                          ? "positive"
                          : b.status === "PROCESSING"
                            ? "info"
                            : "danger"
                      }
                    />
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                    {format(new Date(b.createdAt), "dd MMM yyyy, HH:mm", {
                      locale: localeId,
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {b.credentialsAvailable && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={downloadingId === b.id}
                          onClick={() => handleDownloadCreds(b.id)}
                          className="h-8 gap-1.5 rounded-full bg-dashboard-surface px-3 text-xs font-medium hover:bg-muted cursor-pointer"
                        >
                          {downloadingId === b.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          Kredensial
                        </Button>
                      )}
                      {b.successCount > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          nativeButton={false}
                          render={
                            <Link
                              href={`/dashboard/anggota?importBatchId=${b.id}`}
                              className="inline-flex items-center gap-1.5"
                            />
                          }
                          className="h-8 rounded-full bg-primary/10 px-3 text-xs font-medium text-primary hover:bg-primary hover:text-primary-foreground cursor-pointer"
                        >
                          <span>Anggota</span>
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border/50 px-5 py-3 text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">
            Halaman {pagination.currentPage} dari {pagination.totalPages} (
            {pagination.total} batch)
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 rounded-full bg-dashboard-surface px-3 text-xs cursor-pointer"
            >
              Sebelumnya
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="h-8 rounded-full bg-dashboard-surface px-3 text-xs cursor-pointer"
            >
              Berikutnya
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
