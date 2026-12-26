"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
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
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  dashboardGhostButtonClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  parseWilayahFilterValue,
  useWilayahFilterOptions,
} from "@/hooks/api/useWilayahFilterOptions";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { apiFetch } from "@/lib/api";
import { isSuperAdmin } from "@/lib/rbac";
import { cn } from "@/lib/utils";

type FilterScope = "all" | "active" | "inactive";

interface ExportAnggotaItem {
  namaLengkap?: string;
  noKta?: string;
  statusKta?: string;
  provinsi?: string;
  kotaDomisili?: string;
  noWa?: string;
  akun?: {
    email?: string;
  };
  cabang?: {
    namaCabang?: string;
    provinsi?: string;
  };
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
      desc: "Seluruh basis data dalam cakupan wilayah terpilih",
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

export function DataExportDialog() {
  const { user } = useCurrentUser();
  const isDpp = isSuperAdmin(user);

  const [open, setOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [filterScope, setFilterScope] = useState<FilterScope>("all");
  const [selectedCabang, setSelectedCabang] = useState<string>("ALL");

  const { options: wilayahOptions } = useWilayahFilterOptions({
    user,
    enabled: open && isDpp,
  });

  const activeWilayahFilter = useMemo(
    () => (isDpp ? parseWilayahFilterValue(selectedCabang) : {}),
    [isDpp, selectedCabang],
  );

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
        if (filterScope === "active") queryParams.append("statusKta", "ACTIVE");
        if (filterScope === "inactive") {
          queryParams.append("statusKta", "INACTIVE");
        }
        if (activeWilayahFilter.kodeProvinsi) {
          queryParams.append("kodeProvinsi", activeWilayahFilter.kodeProvinsi);
        }
        if (activeWilayahFilter.provinsi) {
          queryParams.append("provinsi", activeWilayahFilter.provinsi);
        }
        if (activeWilayahFilter.kodeKabupaten) {
          queryParams.append(
            "kodeKabupaten",
            activeWilayahFilter.kodeKabupaten,
          );
        }
        if (activeWilayahFilter.dpc) {
          queryParams.append("dpc", activeWilayahFilter.dpc);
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
      const wilayahSlug =
        activeWilayahFilter.label
          ? `-${activeWilayahFilter.label
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)/g, "")}`
          : "";
      const filename = `Data-Anggota-PIKI${wilayahSlug}-${filterScope}-${timestamp}.${format}`;

      if (format === "csv") {
        const headers = [
          "No",
          "Nama Lengkap",
          "Nomor KTA",
          "Status KTA",
          "Wilayah / DPD",
          "Cabang / DPC",
          "No WhatsApp",
          "Email Akun",
        ];

        const csvRows = [
          headers.join(","),
          ...records.map((r, idx) =>
            [
              idx + 1,
              sanitizeCsvCell(r.namaLengkap || "-"),
              sanitizeCsvCell(r.noKta || "-"),
              sanitizeCsvCell(r.statusKta || "INACTIVE"),
              sanitizeCsvCell(r.provinsi || r.cabang?.provinsi || "-"),
              sanitizeCsvCell(r.cabang?.namaCabang || r.kotaDomisili || "-"),
              sanitizeCsvCell(r.noWa || "-"),
              sanitizeCsvCell(r.akun?.email || "-"),
            ].join(","),
          ),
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

      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader className="space-y-1.5 text-left">
          <DialogTitle className="text-[17px] font-semibold tracking-tight text-foreground">
            Ekspor Data Anggota
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
            Unduh rekapan anggota terdaftar dan status KTA digital dalam format
            CSV (Excel) atau JSON.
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

          {/* 2. Cakupan Wilayah (khusus DPP / Super Admin) */}
          {isDpp ? (
            <div className="space-y-2">
              <p className="text-[13px] font-medium text-foreground">
                Wilayah / Cabang
              </p>
              <SearchableSelect
                value={selectedCabang}
                onValueChange={setSelectedCabang}
                options={wilayahOptions}
                placeholder="Semua Wilayah (Nasional)"
                searchPlaceholder="Cari DPD atau DPC..."
                emptyMessage="Wilayah tidak ditemukan."
                icon={
                  <Building2
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                }
                triggerClassName={cn(
                  dashboardSelectTriggerClass,
                  "w-full font-normal",
                )}
              />
            </div>
          ) : null}

          {/* 3. Lingkup Status Anggota */}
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
