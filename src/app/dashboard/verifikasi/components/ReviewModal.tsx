"use client";

import React, { useState } from "react";
import {
  Loader2,
  Check,
  AlertCircle,
  FileText,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DashboardDetailSheet,
  DetailField,
  DetailSection,
  StatusDotPill,
  drawerDestructiveButtonClass,
  drawerDestructiveSolidButtonClass,
  drawerGhostButtonClass,
  drawerPrimaryButtonClass,
  type StatusPillTone,
} from "@/components/dashboard/ui/dashboard-sheet";
import { RegistrasiItem } from "@/hooks/api/useVerifikasi";
import { getSumberPendaftaranMeta } from "@/hooks/api/useAnggota";
import {
  formatKeanggotaanSummary,
  formatUnitOrganisasiLabel,
  resolveKtaWilayahLabel,
} from "@/lib/kta-display";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

interface ReviewModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  selectedItem: RegistrasiItem | null;
  isPending: boolean;
  processingId: string | null;
  onApprove: (id: string) => void;
  onReject: (id: string, reason: string) => void;
}

function getVerificationStatusMeta(status: string): {
  label: string;
  tone: StatusPillTone;
} {
  if (status.startsWith("PENDING") || status === "BYPASSED_TO_DPD") {
    const label =
      status === "PENDING_VERIFIKASI_DPC"
        ? "Menunggu Verifikasi DPC"
        : status === "PENDING_VERIFIKASI_DPD"
          ? "Menunggu Verifikasi DPD"
          : status === "BYPASSED_TO_DPD"
            ? "Eskalasi ke DPD"
            : status === "PENDING_VERIFIKASI_DPP"
              ? "Menunggu Verifikasi DPP"
              : "Menunggu Verifikasi";
    return { label, tone: "warning" };
  }

  if (status.startsWith("APPROVED")) {
    const label =
      status === "APPROVED_DPC"
        ? "Disetujui DPC"
        : status === "APPROVED_DPD"
          ? "Disetujui DPD"
          : status === "APPROVED_DPP"
            ? "Disetujui DPP (KTA Aktif)"
            : "Disetujui";
    const tone: StatusPillTone =
      status === "APPROVED_DPP" ? "positive" : "info";
    return { label, tone };
  }

  if (status === "REJECTED") {
    return { label: "Pendaftaran Ditolak", tone: "danger" };
  }

  return { label: status.replace(/_/g, " ") || "-", tone: "neutral" };
}

function formatDateTime(dateStr?: string | null) {
  if (!dateStr) return "-";
  try {
    return format(new Date(dateStr), "dd MMMM yyyy, HH:mm", {
      locale: localeId,
    });
  } catch {
    return dateStr;
  }
}

export function ReviewModal({
  isOpen,
  onOpenChange,
  selectedItem,
  isPending,
  processingId,
  onApprove,
  onReject,
}: ReviewModalProps) {
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const handleOpenChange = (open: boolean) => {
    onOpenChange(open);
    if (!open) {
      setTimeout(() => {
        setIsRejecting(false);
        setRejectReason("");
      }, 250);
    }
  };

  const status = selectedItem?.statusVerifikasi || "";
  const isPendingVerifikasi =
    status.startsWith("PENDING") || status === "BYPASSED_TO_DPD";
  const isCurrentPending = Boolean(
    isPending && selectedItem && processingId === selectedItem.id,
  );
  const statusMeta = getVerificationStatusMeta(status);

  const initials = selectedItem?.namaLengkap
    ? selectedItem.namaLengkap
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  const footerActions = !isPendingVerifikasi ? (
    <div className="flex justify-end">
      <Button
        type="button"
        variant="ghost"
        onClick={() => handleOpenChange(false)}
        className={drawerGhostButtonClass}
      >
        Tutup
      </Button>
    </div>
  ) : !isRejecting ? (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
      <Button
        type="button"
        variant="ghost"
        disabled={isCurrentPending}
        onClick={() => setIsRejecting(true)}
        className={drawerDestructiveButtonClass}
      >
        Tolak Pendaftaran
      </Button>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="ghost"
          onClick={() => handleOpenChange(false)}
          className={drawerGhostButtonClass}
        >
          Batal
        </Button>
        <Button
          type="button"
          disabled={isCurrentPending}
          onClick={() => {
            if (selectedItem) {
              onApprove(selectedItem.id);
              handleOpenChange(false);
            }
          }}
          className={drawerPrimaryButtonClass}
        >
          {isCurrentPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Setujui Pendaftar</span>
        </Button>
      </div>
    </div>
  ) : (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        type="button"
        variant="ghost"
        onClick={() => setIsRejecting(false)}
        disabled={isCurrentPending}
        className={drawerGhostButtonClass}
      >
        Kembali
      </Button>
      <Button
        type="button"
        variant="destructive"
        disabled={isCurrentPending || !rejectReason.trim()}
        onClick={() => {
          if (selectedItem) {
            onReject(selectedItem.id, rejectReason.trim());
          }
        }}
        className={drawerDestructiveSolidButtonClass}
      >
        {isCurrentPending && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        )}
        <span>Konfirmasi Tolak</span>
      </Button>
    </div>
  );

  return (
    <DashboardDetailSheet
      open={isOpen}
      onOpenChange={handleOpenChange}
      size="md"
      title="Detail Informasi Pendaftar"
      description={
        isPendingVerifikasi
          ? "Tinjau data dan dokumen calon anggota sebelum memberikan keputusan persetujuan."
          : "Riwayat data lengkap pendaftaran keanggotaan."
      }
      headerExtra={
        selectedItem ? (
          <div className="flex items-center gap-3.5 rounded-2xl bg-dashboard-surface/80 p-3.5 dark:bg-muted/40">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-card text-base font-semibold text-foreground/85 border border-black/[0.04] dark:border-transparent"
            >
              {initials}
            </span>
            <div className="min-w-0 space-y-1">
              <p className="truncate text-[15px] font-semibold text-foreground">
                {selectedItem.namaLengkap}
              </p>
              <StatusDotPill label={statusMeta.label} tone={statusMeta.tone} />
            </div>
          </div>
        ) : undefined
      }
      footer={footerActions}
    >
      {selectedItem && (
        <div className="space-y-6">
          {/* 1. Data Pendaftaran & Wilayah */}
          <DetailSection title="Informasi Pendaftaran">
            <dl className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
              <DetailField label="Email" value={selectedItem.email} />
              <DetailField
                label="No. WhatsApp"
                value={selectedItem.noWa}
                mono
              />
              <DetailField
                label="Pengajuan & Tingkat"
                value={formatKeanggotaanSummary({
                  jenisPengajuan: selectedItem.jenisPengajuan,
                  tingkatKeanggotaan: selectedItem.tingkatKeanggotaan,
                })}
              />
              <DetailField
                label="Unit Organisasi"
                value={formatUnitOrganisasiLabel({
                  tingkatKeanggotaan: selectedItem.tingkatKeanggotaan,
                  cabangNama: selectedItem.cabang?.namaCabang,
                  dpc: selectedItem.dpc,
                  dpd: selectedItem.dpd || selectedItem.dpp,
                })}
              />
              <DetailField
                label="Wilayah KTP (KTA)"
                value={
                  [
                    resolveKtaWilayahLabel({
                      kabupatenKotaKtp: selectedItem.kabupatenKotaKtp,
                      kotaDomisili: selectedItem.kotaDomisili,
                      dpc: selectedItem.dpc,
                      cabangNama: selectedItem.cabang?.namaCabang,
                      fallback: "",
                    }),
                    selectedItem.provinsiKtp,
                  ]
                    .filter(Boolean)
                    .join(", ") || "-"
                }
              />
              <DetailField
                label="Tanggal Mendaftar"
                value={formatDateTime(selectedItem.created_at)}
                mono
              />
              <DetailField
                label="Sumber Pendaftaran"
                value={
                  getSumberPendaftaranMeta(selectedItem.sumberPendaftaran).label
                }
              />
              {selectedItem.tglVerifikasi && (
                <DetailField
                  label="Tanggal Verifikasi"
                  value={formatDateTime(selectedItem.tglVerifikasi)}
                  mono
                />
              )}
            </dl>
          </DetailSection>

          {/* 2. Catatan Verifikasi / Alasan Penolakan */}
          {selectedItem.catatanVerifikasi && (
            <section
              className={
                status === "REJECTED"
                  ? "rounded-2xl border border-rose-500/25 bg-rose-500/[0.06] p-4 space-y-1.5"
                  : "rounded-2xl bg-dashboard-surface/75 p-4 space-y-1.5 dark:bg-muted/35"
              }
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                {status === "REJECTED" ? (
                  <AlertCircle
                    className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <FileText
                    className="h-4 w-4 text-primary shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={
                    status === "REJECTED"
                      ? "text-rose-700 dark:text-rose-300"
                      : "text-foreground"
                  }
                >
                  {status === "REJECTED"
                    ? "Alasan Penolakan"
                    : "Catatan Verifikasi"}
                </span>
              </div>
              <p className="text-[13px] text-muted-foreground leading-relaxed pl-6">
                {selectedItem.catatanVerifikasi}
              </p>
            </section>
          )}

          {/* 3. Lampiran Dokumen */}
          <DetailSection title="Lampiran Dokumen">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {selectedItem.fileKtpUrl ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-card p-3.5 border border-black/[0.04] dark:border-transparent">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-dashboard-surface text-primary dark:bg-muted">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-foreground">
                        Dokumen KTP
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Identitas resmi
                      </p>
                    </div>
                  </div>
                  <a
                    href={selectedItem.fileKtpUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-dashboard-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-primary hover:text-primary-foreground dark:bg-muted"
                  >
                    <span>Lihat</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <div className="flex items-center justify-center rounded-xl border border-dashed border-border/70 p-4 text-center text-xs text-muted-foreground">
                  Dokumen KTP tidak tersedia
                </div>
              )}

              {selectedItem.buktiBayarUrl ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-card p-3.5 border border-black/[0.04] dark:border-transparent">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-dashboard-surface text-emerald-600 dark:bg-muted dark:text-emerald-400">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-foreground">
                        Bukti Bayar
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Iuran KTA
                      </p>
                    </div>
                  </div>
                  <a
                    href={selectedItem.buktiBayarUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-dashboard-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-primary hover:text-primary-foreground dark:bg-muted"
                  >
                    <span>Lihat</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <div className="flex items-center justify-center rounded-xl border border-dashed border-border/70 p-4 text-center text-xs text-muted-foreground">
                  Bukti bayar tidak dilampirkan
                </div>
              )}
            </div>
          </DetailSection>

          {/* 4. Form Alasan Penolakan (muncul saat tombol Tolak diklik) */}
          {isRejecting && (
            <section className="space-y-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/[0.05] p-4">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <Label htmlFor="reject-reason" className="text-[13.5px] font-semibold">
                  Alasan Penolakan Pendaftaran
                </Label>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Alasan ini dicatat dalam riwayat verifikasi dan dikirimkan
                kepada calon anggota.
              </p>
              <Textarea
                id="reject-reason"
                autoFocus
                placeholder="Contoh: Foto KTP buram atau tidak terbaca jelas, mohon unggah ulang foto KTP yang terang."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="min-h-[96px] rounded-xl bg-card text-sm resize-none focus-visible:ring-rose-500"
              />
            </section>
          )}
        </div>
      )}
    </DashboardDetailSheet>
  );
}
