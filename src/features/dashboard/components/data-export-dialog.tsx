"use client";

import React, { useState } from "react";
import Cookies from "js-cookie";
import { toast } from "sonner";
import { Download, FileSpreadsheet, FileJson, Loader2, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const API_BASE = process.env.NEXT_PUBLIC_API_URL;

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

const filterOptions: Array<{ id: FilterScope; label: string; desc: string }> = [
  {
    id: "all",
    label: "Semua Anggota (Aktif & Belum Aktif)",
    desc: "Seluruh basis data dalam cakupan wilayah Anda",
  },
  {
    id: "active",
    label: "Hanya Anggota KTA Aktif",
    desc: "Telah diterbitkan nomor KTA digital resmi",
  },
  {
    id: "inactive",
    label: "Hanya Menunggu Verifikasi",
    desc: "Berkas pengajuan yang belum disetujui",
  },
];

export function DataExportDialog() {
  const [open, setOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [filterScope, setFilterScope] = useState<FilterScope>("all");

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const token = Cookies.get("token");

      const queryParams = new URLSearchParams();
      queryParams.append("pageSize", "500");
      if (filterScope === "active") queryParams.append("statusKta", "ACTIVE");
      if (filterScope === "inactive") queryParams.append("statusKta", "INACTIVE");

      const res = await fetch(`${API_BASE}/anggotas/?${queryParams.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error("Gagal mengambil data untuk diekspor");
      }

      const json = await res.json();
      const records: ExportAnggotaItem[] = json.data || [];

      if (records.length === 0) {
        toast.info("Tidak ada data anggota yang sesuai dengan kriteria.");
        setIsExporting(false);
        return;
      }

      const timestamp = new Date().toISOString().slice(0, 10);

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
          ...records.map((r, idx) => {
            const no = idx + 1;
            const nama = `"${(r.namaLengkap || "").replace(/"/g, '""')}"`;
            const noKta = `"${r.noKta || "-"}"`;
            const statusKta = `"${r.statusKta || "INACTIVE"}"`;
            const prov = `"${(r.provinsi || r.cabang?.provinsi || "-").replace(/"/g, '""')}"`;
            const dpc = `"${(r.cabang?.namaCabang || r.kotaDomisili || "-").replace(/"/g, '""')}"`;
            const wa = `"${r.noWa || "-"}"`;
            const email = `"${r.akun?.email || "-"}"`;
            return [no, nama, noKta, statusKta, prov, dpc, wa, email].join(",");
          }),
        ];

        const blob = new Blob(["\uFEFF" + csvRows.join("\r\n")], {
          type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `Data-Anggota-PIKI-${filterScope}-${timestamp}.csv`);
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
        link.setAttribute("href", url);
        link.setAttribute("download", `Data-Anggota-PIKI-${filterScope}-${timestamp}.json`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      toast.success("Berhasil mengekspor data anggota PIKI.");
      setOpen(false);
    } catch (err: unknown) {
      console.error("Export Error:", err);
      const msg =
        err instanceof Error ? err.message : "Terjadi kesalahan saat mengekspor data";
      toast.error(msg);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size="sm"
            className="h-10 gap-2 rounded-full bg-primary px-4 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
          />
        }
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>Ekspor Data</span>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Ekspor Data Anggota
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Unduh rekapan anggota terdaftar dan status KTA digital dalam format CSV (Excel) atau JSON.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* 1. Format Berkas */}
          <fieldset className="space-y-2.5">
            <legend className="text-[13px] font-medium text-foreground">
              Format Berkas
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              <label
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border-2 p-3 transition-colors cursor-pointer",
                  format === "csv"
                    ? "border-primary bg-primary/[0.04]"
                    : "border-border/70 hover:bg-muted/40",
                )}
              >
                <input
                  type="radio"
                  name="export-format"
                  value="csv"
                  checked={format === "csv"}
                  onChange={() => setFormat("csv")}
                  className="sr-only"
                />
                <FileSpreadsheet
                  className={cn(
                    "h-5 w-5 shrink-0",
                    format === "csv" ? "text-primary" : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-foreground">CSV (.csv)</p>
                  <p className="text-xs text-muted-foreground truncate">Excel &amp; Sheets</p>
                </div>
              </label>

              <label
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border-2 p-3 transition-colors cursor-pointer",
                  format === "json"
                    ? "border-primary bg-primary/[0.04]"
                    : "border-border/70 hover:bg-muted/40",
                )}
              >
                <input
                  type="radio"
                  name="export-format"
                  value="json"
                  checked={format === "json"}
                  onChange={() => setFormat("json")}
                  className="sr-only"
                />
                <FileJson
                  className={cn(
                    "h-5 w-5 shrink-0",
                    format === "json" ? "text-primary" : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-foreground">JSON (.json)</p>
                  <p className="text-xs text-muted-foreground truncate">Struktur lengkap</p>
                </div>
              </label>
            </div>
          </fieldset>

          {/* 2. Lingkup Status Anggota */}
          <fieldset className="space-y-2.5">
            <legend className="text-[13px] font-medium text-foreground">
              Lingkup Status Anggota
            </legend>
            <div className="space-y-2">
              {filterOptions.map((opt) => {
                const selected = filterScope === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 cursor-pointer transition-colors",
                      selected
                        ? "border-primary bg-primary/[0.04]"
                        : "border-border/70 hover:bg-muted/30",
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
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-foreground">
                        {opt.label}
                      </p>
                      <p className="text-xs text-muted-foreground">{opt.desc}</p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border",
                      )}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOpen(false)}
            disabled={isExporting}
            className="h-9 rounded-full px-4 text-[13px] cursor-pointer"
          >
            Batal
          </Button>
          <Button
            size="sm"
            onClick={handleExport}
            disabled={isExporting}
            aria-busy={isExporting}
            className="h-9 gap-2 rounded-full px-4 text-[13px] font-medium cursor-pointer"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unduh File</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
