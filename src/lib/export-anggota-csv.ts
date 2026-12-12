import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import type { AnggotaItem } from "@/hooks/api/useAnggota";

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "").replace(/\r?\n/g, " ");
  return `"${str.replace(/"/g, '""')}"`;
}

function slugifyFilenamePart(label: string): string {
  return label
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48);
}

function formatTanggalTerdaftar(item: AnggotaItem): string {
  const dateStr = item.insert_at || item.created_at;
  if (!dateStr) return "-";
  try {
    return format(new Date(dateStr), "dd MMM yyyy", { locale: localeId });
  } catch {
    return "-";
  }
}

export interface ExportAnggotaCsvOptions {
  /** Label cabang/wilayah aktif untuk penamaan file (mis. "DPC Medan"). */
  cabangLabel?: string;
  /** True jika ekspor berasal dari baris terpilih (checkbox). */
  isSelectedOnly?: boolean;
}

/**
 * Mengekspor daftar anggota ke file CSV (UTF-8 BOM) agar langsung rapi
 * saat dibuka di Microsoft Excel maupun Google Sheets.
 */
export function exportAnggotaToCsv(
  records: AnggotaItem[],
  options: ExportAnggotaCsvOptions = {},
): string {
  const headers = [
    "No",
    "Nama Lengkap",
    "No. KTA",
    "Status KTA",
    "Wilayah / DPD",
    "Cabang / DPC",
    "No. WhatsApp",
    "Email",
    "Tanggal Terdaftar",
  ];

  const rows = records.map((item, idx) => {
    const cabangName =
      item.cabang?.namaCabang ||
      item.akun?.registrasiList?.dpc ||
      item.kotaDomisili ||
      "-";
    const provName =
      item.cabang?.provinsi ||
      item.provinsi ||
      item.akun?.registrasiList?.dpd ||
      "-";
    const statusLabel = item.statusKta === "ACTIVE" ? "Aktif" : "Non-Aktif";

    return [
      idx + 1,
      item.namaLengkap || "-",
      item.noKta || "Belum terbit",
      statusLabel,
      provName,
      cabangName,
      item.noWa || "-",
      item.akun?.email || "-",
      formatTanggalTerdaftar(item),
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  const csvContent = "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

  const dateStamp = new Date().toISOString().slice(0, 10);
  const scopeSlug = options.cabangLabel
    ? slugifyFilenamePart(options.cabangLabel)
    : "Semua-Wilayah";
  const selectionSuffix = options.isSelectedOnly
    ? `-Terpilih-${records.length}`
    : "";
  const filename = `Data-Anggota-PIKI-${scopeSlug}${selectionSuffix}-${dateStamp}.csv`;

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}
