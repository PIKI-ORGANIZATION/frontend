"use client";

import React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  DashboardDetailSheet,
  DetailField,
  DetailSection,
  StatusDotPill,
  drawerDestructiveButtonClass,
  drawerGhostButtonClass,
  drawerPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-sheet";
import { PengurusItem } from "@/features/pengurus/types";
import {
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  EyeOff,
  Globe,
  Mail,
  Trash2,
  Users,
} from "lucide-react";

interface PengurusDetailDrawerProps {
  item: PengurusItem | null;
  allItems: PengurusItem[];
  canManage?: boolean;
  canManageItem?: (item: PengurusItem) => boolean;
  onClose: () => void;
  onEdit: (item: PengurusItem) => void;
  onDelete: (id: string) => void;
  onToggleStatus?: (id: string) => void;
  onNavigate?: (item: PengurusItem) => void;
}

export function PengurusDetailDrawer({
  item,
  allItems,
  canManage = true,
  canManageItem,
  onClose,
  onEdit,
  onDelete,
  onToggleStatus,
  onNavigate,
}: PengurusDetailDrawerProps) {
  const currentIndex = item
    ? allItems.findIndex((m) => m.id === item.id)
    : -1;
  const isBlobOrData =
    item?.foto?.startsWith("data:") || item?.foto?.startsWith("blob:");
  const itemCanManage = Boolean(
    item && canManage && (canManageItem ? canManageItem(item) : true),
  );

  const kategoriLabel =
    item?.kategori === "INTI"
      ? "Pimpinan Inti"
      : item?.kategori === "BIDANG"
        ? "Dewan Pengurus & Bidang"
        : "Dewan Penasehat & Pakar";

  return (
    <DashboardDetailSheet
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="lg"
      title={item?.nama || "Detail Pengurus"}
      description={
        item
          ? `${item.jabatan} · Masa Bakti ${item.periode}`
          : "Informasi struktur dan profil pengurus."
      }
      headerExtra={
        item ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusDotPill
              label={
                item.status === "PUBLISHED" ? "Periode Aktif" : "Nonaktif"
              }
              tone={item.status === "PUBLISHED" ? "positive" : "warning"}
            />
            <StatusDotPill label={kategoriLabel} tone="info" />
            {allItems.length > 1 && currentIndex >= 0 ? (
              <div className="ml-auto inline-flex items-center gap-0.5 rounded-xl bg-dashboard-surface p-0.5 font-mono text-xs tabular-nums text-foreground/70 dark:bg-dashboard-surface">
                <button
                  type="button"
                  disabled={currentIndex <= 0}
                  onClick={() =>
                    currentIndex > 0 && onNavigate?.(allItems[currentIndex - 1])
                  }
                  aria-label="Pengurus sebelumnya"
                  className="flex min-h-10 min-w-10 sm:min-h-8 sm:min-w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <span className="px-1.5">
                  {currentIndex + 1}/{allItems.length}
                </span>
                <button
                  type="button"
                  disabled={currentIndex >= allItems.length - 1}
                  onClick={() =>
                    currentIndex < allItems.length - 1 &&
                    onNavigate?.(allItems[currentIndex + 1])
                  }
                  aria-label="Pengurus selanjutnya"
                  className="flex min-h-10 min-w-10 sm:min-h-8 sm:min-w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        ) : undefined
      }
      footer={
        item && itemCanManage ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                onClose();
                onDelete(item.id);
              }}
              className={drawerDestructiveButtonClass}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              <span>Hapus Pengurus</span>
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              {onToggleStatus && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => onToggleStatus(item.id)}
                  className={drawerGhostButtonClass}
                >
                  {item.status === "PUBLISHED" ? (
                    <>
                      <EyeOff className="size-4" aria-hidden="true" />
                      <span>Jadikan Draf</span>
                    </>
                  ) : (
                    <>
                      <Eye className="size-4" aria-hidden="true" />
                      <span>Tayangkan</span>
                    </>
                  )}
                </Button>
              )}

              <Button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(item);
                }}
                className={drawerPrimaryButtonClass}
              >
                <Edit2 className="size-4" aria-hidden="true" />
                <span>Ubah Data</span>
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {item ? (
        <div className="space-y-6">
          {/* 1. Ringkasan Identitas & Foto Proporsional */}
          <div className="flex flex-col gap-4 rounded-2xl bg-dashboard-surface/75 p-4 dark:bg-muted/35 sm:flex-row sm:items-center sm:p-5">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border border-black/[0.05] bg-card dark:border-transparent sm:size-24">
              {item.foto ? (
                <Image
                  src={item.foto}
                  alt={item.nama}
                  fill
                  unoptimized={isBlobOrData}
                  className="object-cover object-top"
                  sizes="96px"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                  <Users className="size-7" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[15px] font-semibold leading-snug text-foreground">
                  {item.jabatan}
                </p>
                <span className="inline-flex items-center rounded-full bg-card px-2.5 py-0.5 font-mono text-[11.5px] font-medium tabular-nums text-muted-foreground dark:bg-muted/70">
                  Urutan #{item.urutan}
                </span>
              </div>

              <p className="text-[13px] text-muted-foreground">
                {item.cabangNama || "Pusat / Nasional (DPP)"} · Masa Bakti{" "}
                <span className="font-mono tabular-nums">{item.periode}</span>
              </p>

              {(item.email || item.linkedin) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {item.email && (
                    <a
                      href={`mailto:${item.email}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted dark:bg-muted/70"
                    >
                      <Mail className="size-3.5 text-muted-foreground" />
                      <span>{item.email}</span>
                    </a>
                  )}
                  {item.linkedin && (
                    <a
                      href={item.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted dark:bg-muted/70"
                    >
                      <Globe className="size-3.5 text-muted-foreground" />
                      <span>Profil Web / LinkedIn</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 2. Profil & Rekam Jejak */}
          <DetailSection title="Profil & Rekam Jejak">
            <p className="text-[13.5px] leading-relaxed text-foreground/90 whitespace-pre-line">
              {item.deskripsi ||
                `Pengurus resmi Persatuan Inteligensia Kristen Indonesia (PIKI) masa bakti ${item.periode}.`}
            </p>
          </DetailSection>

          {/* 3. Informasi Organisasi & Status (Grid 2-Kolom Semantik) */}
          <DetailSection title="Informasi Organisasi & Status">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailField
                label="Kategori Kepengurusan"
                value={kategoriLabel}
              />
              <DetailField
                label="Bidang / Departemen"
                value={item.bidang || "Umum (Tanpa Bidang)"}
              />
              <DetailField
                label="Wilayah / Cabang"
                value={item.cabangNama || "Pusat / Nasional (DPP)"}
              />
              <DetailField label="Periode Resmi" value={item.periode} mono />
              <DetailField
                label="Urutan Tampil"
                value={`#${item.urutan}`}
                mono
              />
              <DetailField
                label="Terakhir Diperbarui"
                value={new Date(item.updatedAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              />
            </dl>
          </DetailSection>
        </div>
      ) : null}
    </DashboardDetailSheet>
  );
}
