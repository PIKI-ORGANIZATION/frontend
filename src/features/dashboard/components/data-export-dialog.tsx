"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import {
  Check,
  Download,
  FileJson,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import {
  CabangFilterPopover,
  WilayahFilterPopover,
} from "@/components/dashboard/filters/wilayah-cabang-filters";
import {
  dashboardGhostButtonClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { useCabangWilayahFilterData } from "@/hooks/api/useWilayahFilterOptions";
import { appendDemografiFilterParams } from "@/hooks/api/useSatuData";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { apiFetch } from "@/lib/api";
import { isSuperAdmin } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type { SatuDataDemografiFilter } from "@/types/cms";
import { computeAgeYearsFromIso, resolveStatusMeta } from "./satu-data.constants";

type FilterScope = "all" | "active" | "inactive";

interface ExportAnggotaItem {
  namaLengkap?: string;
  noKta?: string;
  statusKta?: string;
  tanggalLahir?: string | null;
  provinsi?: string;
  kotaDomisili?: string;
  noWa?: string;
  sumberPendaftaran?: string;
  pendidikanRef?: {
    nama?: string;
  } | null;
  pekerjaanRef?: {
    nama?: string;
  } | null;
  akun?: {
    email?: string;
  };
  cabang?: {
    namaCabang?: string;
    provinsi?: string;
  };
}

interface DataExportDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
  segmentFilters?: SatuDataDemografiFilter;
  segmentSummary?: string;
  segmentTotal?: number;
}

interface AnggotaListApiResponse {
  success?: boolean;
  data?: ExportAnggotaItem[];
  pagination?: {
    total?: number;
    totalPages?: number;
  };
}

const FILTER_OPTIONS: Array<{ id: FilterScope; label: string; desc: string }> =
  [
    {
      id: "all",
      label: "Semua Anggota",
      desc: "Seluruh basis data dalam cakupan wilayah dan cabang terpilih",
    },
    {
      id: "active",
      label: "Hanya KTA Aktif",
      desc: "Anggota yang sudah memiliki nomor KTA digital resmi",
    },
    {
      id: "inactive",
      label: "KTA Belum Aktif / Nonaktif",
      desc: "Anggota yang KTA digitalnya belum terbit atau nonaktif",
    },
  ];

function sanitizeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  // Prevent CSV formula injection in Excel/Sheets
  const guarded = /^[=+\-@\t\r]/.test(safe) ? `'${safe}` : safe;
  return `"${guarded}"`;
}

export function DataExportDialog({
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  hideTrigger = false,
  segmentFilters,
  segmentSummary,
  segmentTotal,
}: DataExportDialogProps = {}) {
  const { user } = useCurrentUser();
  const isDpp = isSuperAdmin(user);

  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;

  const isSegmentMode = Boolean(segmentFilters);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [filterScope, setFilterScope] = useState<FilterScope>("all");
  const [selectedWilayah, setSelectedWilayah] = useState<string>("");
  const [selectedDpd, setSelectedDpd] = useState<string>("");
  const [selectedDpc, setSelectedDpc] = useState<string>("");

  const { tingkat, wilayahOptions, dpdOptions, dpcOptions } =
    useCabangWilayahFilterData({
      user,
      enabled: open && isDpp && !isSegmentMode,
    });

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setExportError(null);
    }
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      setExportError(null);

      const batchSize = 500;
      const records: ExportAnggotaItem[] = [];
      let page = 1;
      let totalPages = 1;

      do {
        const queryParams = new URLSearchParams();
        queryParams.append("currentPage", String(page));
        queryParams.append("pageSize", String(batchSize));

        if (isSegmentMode && segmentFilters) {
          appendDemografiFilterParams(queryParams, segmentFilters);
        } else {
          if (filterScope === "active")
            queryParams.append("statusKta", "ACTIVE");
          if (filterScope === "inactive") {
            queryParams.append("statusKta", "INACTIVE");
          }
          if (selectedWilayah) {
            queryParams.append("wilayahProvinsi", selectedWilayah);
          }
          if (selectedDpd) {
            queryParams.append("kodeProvinsi", selectedDpd);
          }
          if (selectedDpc) {
            queryParams.append("kodeKabupaten", selectedDpc);
          }
        }

        const json = await apiFetch<AnggotaListApiResponse>(
          `/anggotas/?${queryParams.toString()}`,
        );

        const batch = Array.isArray(json?.data) ? json.data : [];
        records.push(...batch);
        totalPages = json?.pagination?.totalPages ?? 1;
        page += 1;
      } while (page <= totalPages && page <= 20);

      if (records.length === 0) {
        toast.info("Tidak ada data anggota yang sesuai dengan kriteria.");
        return;
      }

      const timestamp = new Date().toISOString().slice(0, 10);
      const selectedLocLabel = selectedDpc
        ? dpcOptions.find((d) => d.kodeKabupaten === selectedDpc)?.nama
        : selectedDpd
          ? `dpd-${dpdOptions.find((d) => d.kodeProvinsi === selectedDpd)?.nama ?? selectedDpd}`
          : selectedWilayah
            ? wilayahOptions.find((w) => w.kodeProvinsi === selectedWilayah)?.nama
            : undefined;
      const wilayahSlug = isSegmentMode
        ? "-segmen-demografi"
        : selectedLocLabel
          ? `-${selectedLocLabel
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)/g, "")}`
          : "";
      const scopeSlug = isSegmentMode ? "" : `-${filterScope}`;
      const filename = `Data-Anggota-PIKI${wilayahSlug}${scopeSlug}-${timestamp}.${format}`;

      if (format === "csv") {
        const headers = [
          "No",
          "Nama Lengkap",
          "Nomor KTA",
          "Status KTA",
          "Pendidikan",
          "Tanggal Lahir",
          "Usia (Tahun)",
          "Pekerjaan",
          "Wilayah (Provinsi)",
          "Cabang (DPP/DPD/DPC)",
          "Sumber Pendaftaran",
          "No WhatsApp",
          "Email Akun",
        ];

        const csvRows = [
          headers.join(","),
          ...records.map((r, idx) => {
            const ageYears = computeAgeYearsFromIso(r.tanggalLahir);
            const dobFormatted = r.tanggalLahir
              ? new Date(r.tanggalLahir).toLocaleDateString("id-ID")
              : "-";
            const sumberLabel = resolveStatusMeta(
              "sumber",
              r.sumberPendaftaran || "WEB_REGISTRASI",
            ).label;
            return [
              idx + 1,
              sanitizeCsvCell(r.namaLengkap || "-"),
              sanitizeCsvCell(r.noKta || "-"),
              sanitizeCsvCell(r.statusKta || "INACTIVE"),
              sanitizeCsvCell(r.pendidikanRef?.nama || "-"),
              sanitizeCsvCell(dobFormatted),
              sanitizeCsvCell(ageYears !== null ? String(ageYears) : "-"),
              sanitizeCsvCell(r.pekerjaanRef?.nama || "-"),
              sanitizeCsvCell(r.provinsi || r.cabang?.provinsi || "-"),
              sanitizeCsvCell(r.cabang?.namaCabang || r.kotaDomisili || "-"),
              sanitizeCsvCell(sumberLabel),
              sanitizeCsvCell(r.noWa || "-"),
              sanitizeCsvCell(r.akun?.email || "-"),
            ].join(",");
          }),
        ];

        const blob = new Blob(["\uFEFF" + csvRows.join("\r\n")], {
          type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(records, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      toast.success(
        `${records.length.toLocaleString("id-ID")} data anggota berhasil diekspor (${filename}).`,
      );
      setOpen(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengekspor data anggota.";
      setExportError(msg);
      toast.error(msg);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!hideTrigger ? (
        <DialogTrigger
          render={
            <Button
              size="sm"
              className={cn(dashboardPrimaryButtonClass, "gap-2 px-4")}
            />
          }
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Ekspor Data</span>
        </DialogTrigger>
      ) : null}

      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader className="space-y-1.5 text-left">
          <DialogTitle className="text-[17px] font-semibold tracking-tight text-foreground">
            {isSegmentMode ? "Ekspor Segmen Demografi" : "Ekspor Data Anggota"}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
            {isSegmentMode
              ? "Unduh daftar anggota sesuai seluruh filter demografi yang sedang aktif dalam format CSV (Excel) atau JSON."
              : "Unduh rekapan anggota terdaftar dan status KTA digital dalam format CSV (Excel) atau JSON."}
          </DialogDescription>
        </DialogHeader>

        <fieldset
          disabled={isExporting}
          aria-busy={isExporting}
          className="space-y-5 pt-1"
        >
          {exportError ? (
            <FormAlert
              variant="error"
              title="Gagal mengekspor data"
              message={exportError}
            />
          ) : null}

          {isSegmentMode ? (
            <div className="rounded-xl bg-dashboard-surface p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  Filter Segmen Aktif
                </span>
                {segmentTotal !== undefined ? (
                  <span className="font-mono font-semibold tabular-nums text-primary dark:text-blue-400">
                    {segmentTotal.toLocaleString("id-ID")} anggota
                  </span>
                ) : null}
              </div>
              {segmentSummary ? (
                <p className="mt-1.5 leading-relaxed text-foreground/75">
                  {segmentSummary}
                </p>
              ) : null}
            </div>
          ) : null}

          {/* 1. Format Berkas */}
          <div className="space-y-2">
            <p className="text-[13px] font-medium text-foreground">
              Format Berkas
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: "csv" as const,
                    title: "CSV (.csv)",
                    subtitle: "Excel & Sheets",
                    icon: FileSpreadsheet,
                  },
                  {
                    id: "json" as const,
                    title: "JSON (.json)",
                    subtitle: "Struktur lengkap",
                    icon: FileJson,
                  },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const selected = format === item.id;
                return (
                  <label
                    key={item.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors",
                      selected
                        ? "border-primary/60 bg-primary/[0.08]"
                        : "border-transparent bg-dashboard-surface hover:bg-muted/70",
                    )}
                  >
                    <input
                      type="radio"
                      name="export-format"
                      value={item.id}
                      checked={selected}
                      onChange={() => setFormat(item.id)}
                      className="sr-only"
                    />
                    <Icon
                      className={cn(
                        "size-5 shrink-0 transition-colors",
                        selected ? "text-primary" : "text-muted-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 2. Filter Wilayah & Cabang (khusus DPP / Super Admin saat mode non-segmen) */}
          {isDpp && !isSegmentMode ? (
            <div className="space-y-2">
              <p className="text-[13px] font-medium text-foreground">
                Wilayah &amp; Cabang
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <WilayahFilterPopover
                  multiple={false}
                  options={wilayahOptions}
                  selected={selectedWilayah ? [selectedWilayah] : []}
                  onToggle={(kode) =>
                    setSelectedWilayah((prev) => (prev === kode ? "" : kode))
                  }
                  onClear={() => setSelectedWilayah("")}
                  size="md"
                  triggerVariant="surface"
                  showIcon
                />
                <CabangFilterPopover
                  multiple={false}
                  tingkat={tingkat}
                  dpdOptions={dpdOptions}
                  dpcOptions={dpcOptions}
                  selectedDpd={selectedDpd ? [selectedDpd] : []}
                  selectedDpc={selectedDpc ? [selectedDpc] : []}
                  onToggleDpd={(kode) => {
                    setSelectedDpd((prev) => (prev === kode ? "" : kode));
                    setSelectedDpc("");
                  }}
                  onToggleDpc={(kode) => {
                    setSelectedDpc((prev) => (prev === kode ? "" : kode));
                    setSelectedDpd("");
                  }}
                  onClear={() => {
                    setSelectedDpd("");
                    setSelectedDpc("");
                  }}
                  size="md"
                  triggerVariant="surface"
                  showIcon
                />
              </div>
            </div>
          ) : null}

          {/* 3. Lingkup Status Anggota (hanya saat mode non-segmen) */}
          {!isSegmentMode ? (
            <div className="space-y-2">
              <p className="text-[13px] font-medium text-foreground">
                Lingkup Status Anggota
              </p>
              <div className="space-y-2">
                {FILTER_OPTIONS.map((opt) => {
                  const selected = filterScope === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors",
                        selected
                          ? "border-primary/60 bg-primary/[0.08]"
                          : "border-transparent bg-dashboard-surface hover:bg-muted/70",
                      )}
                    >
                      <input
                        type="radio"
                        name="export-scope"
                        value={opt.id}
                        checked={selected}
                        onChange={() => setFilterScope(opt.id)}
                        className="sr-only"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[13.5px] font-medium text-foreground">
                          {opt.label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {opt.desc}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border/80 bg-card",
                        )}
                      >
                        {selected ? <Check className="size-3 stroke-[2.75]" /> : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}
        </fieldset>

        <DialogFooter className="gap-2 pt-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenChange(false)}
            disabled={isExporting}
            className={dashboardGhostButtonClass}
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            aria-busy={isExporting}
            className={cn(dashboardPrimaryButtonClass, "min-w-[136px]")}
          >
            {isExporting ? (
              <>
                <Loader2
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                <span>Memproses…</span>
              </>
            ) : (
              <>
                <Download className="size-4" aria-hidden="true" />
                <span>Unduh File</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
