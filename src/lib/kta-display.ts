export type JenisPengajuan = "ANGGOTA" | "PENGURUS";
export type TingkatKeanggotaan = "DPP" | "DPD" | "DPC";
export type LingkupWilayah = "DAERAH" | "PUSAT";

export function extractWilayahFromAlamatKtp(alamatKtp?: string | null): {
  kabupatenKotaKtp: string | null;
  provinsiKtp: string | null;
} {
  if (!alamatKtp || !alamatKtp.trim()) {
    return { kabupatenKotaKtp: null, provinsiKtp: null };
  }
  const trimmed = alamatKtp.trim();
  const kabMatch = /Kec\.\s*[^,]+,\s*([^,]+),\s*Prov\./i.exec(trimmed);
  const provMatch = /Prov\.\s*([^,]+)$/i.exec(trimmed);
  return {
    kabupatenKotaKtp: kabMatch?.[1]?.trim() || null,
    provinsiKtp: provMatch?.[1]?.trim() || null,
  };
}

/**
 * Single source of truth untuk label WILAYAH yang dicetak pada KTA Digital
 * (Portal Preview, Profil Publik QR, dan selaras dengan PDF generator backend).
 * Memprioritaskan Kabupaten/Kota KTP.
 */
export function resolveKtaWilayahLabel(params: {
  kabupatenKotaKtp?: string | null;
  alamatKtp?: string | null;
  kotaDomisili?: string | null;
  dpc?: string | null;
  cabangNama?: string | null;
  fallback?: string;
}): string {
  if (params.kabupatenKotaKtp && params.kabupatenKotaKtp.trim()) {
    return params.kabupatenKotaKtp.trim();
  }
  const parsed = extractWilayahFromAlamatKtp(params.alamatKtp);
  if (parsed.kabupatenKotaKtp) {
    return parsed.kabupatenKotaKtp;
  }
  if (params.kotaDomisili && params.kotaDomisili.trim()) {
    return params.kotaDomisili.trim();
  }
  if (params.dpc && params.dpc.trim()) {
    return params.dpc.trim();
  }
  if (params.cabangNama && params.cabangNama.trim()) {
    return params.cabangNama.trim();
  }
  return params.fallback ?? "Belum ditetapkan";
}

export function formatJenisPengajuanLabel(
  jenis?: string | null,
): "Anggota" | "Pengurus" {
  return String(jenis || "").toUpperCase() === "PENGURUS"
    ? "Pengurus"
    : "Anggota";
}

export function formatTingkatKeanggotaanLabel(
  tingkat?: string | null,
): "DPP" | "DPD" | "DPC" {
  const upper = String(tingkat || "").toUpperCase();
  if (upper === "DPP") return "DPP";
  if (upper === "DPD") return "DPD";
  return "DPC";
}

export function formatKeanggotaanSummary(params: {
  jenisPengajuan?: string | null;
  tingkatKeanggotaan?: string | null;
}): string {
  const jenis = formatJenisPengajuanLabel(params.jenisPengajuan);
  const tingkat = formatTingkatKeanggotaanLabel(params.tingkatKeanggotaan);
  return `${jenis} · ${tingkat}`;
}

export function formatUnitOrganisasiLabel(params: {
  tingkatKeanggotaan?: string | null;
  cabangNama?: string | null;
  dpc?: string | null;
  dpd?: string | null;
}): string {
  const tingkat = formatTingkatKeanggotaanLabel(params.tingkatKeanggotaan);
  if (tingkat === "DPP") {
    return "DPP PIKI (Pusat)";
  }
  if (tingkat === "DPD") {
    if (params.dpd?.trim()) {
      return params.dpd.toUpperCase().startsWith("DPD")
        ? params.dpd.trim()
        : `DPD ${params.dpd.trim()}`;
    }
    if (params.cabangNama?.trim()) return params.cabangNama.trim();
    return "DPD PIKI";
  }
  if (params.dpc?.trim()) {
    return params.dpc.toUpperCase().startsWith("DPC")
      ? params.dpc.trim()
      : `DPC ${params.dpc.trim()}`;
  }
  if (params.cabangNama?.trim()) return params.cabangNama.trim();
  if (params.dpd?.trim()) return `DPD ${params.dpd.trim()}`;
  return "Belum ditetapkan";
}
