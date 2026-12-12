/**
 * Skala warna choropleth 5-tingkat berbasis warna brand PIKI (#0b59a1)
 * dengan langkah kontras perceptual yang seimbang di Light Mode (#ffffff)
 * dan Dark Mode (#131414) sesuai Modern Web Guidance (Color).
 */

export interface ChoroplethTier {
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  fillClass: string;
  swatchClass: string;
}

export const CHOROPLETH_TIERS: readonly ChoroplethTier[] = [
  {
    level: 0,
    label: "Belum ada",
    fillClass: "fill-[#e4e4e7] dark:fill-[#222428]",
    swatchClass: "bg-[#e4e4e7] dark:bg-[#222428]",
  },
  {
    level: 1,
    label: "Rendah",
    fillClass: "fill-[#cde2f7] dark:fill-[#153150]",
    swatchClass: "bg-[#cde2f7] dark:bg-[#153150]",
  },
  {
    level: 2,
    label: "Sedang",
    fillClass: "fill-[#7cb5eb] dark:fill-[#174e87]",
    swatchClass: "bg-[#7cb5eb] dark:bg-[#174e87]",
  },
  {
    level: 3,
    label: "Tinggi",
    fillClass: "fill-[#2a7bc5] dark:fill-[#1f72bf]",
    swatchClass: "bg-[#2a7bc5] dark:bg-[#1f72bf]",
  },
  {
    level: 4,
    label: "Sangat Tinggi",
    fillClass: "fill-[#0b59a1] dark:fill-[#4ca0f5]",
    swatchClass: "bg-[#0b59a1] dark:bg-[#4ca0f5]",
  },
] as const;

/** Menentukan level choropleth (0–4) secara proporsional terhadap nilai maksimum aktif. */
export function getChoroplethTier(value: number, maxValue: number): ChoroplethTier {
  if (!value || value <= 0 || maxValue <= 0) {
    return CHOROPLETH_TIERS[0];
  }
  const ratio = value / maxValue;
  if (ratio <= 0.22) return CHOROPLETH_TIERS[1];
  if (ratio <= 0.48) return CHOROPLETH_TIERS[2];
  if (ratio <= 0.76) return CHOROPLETH_TIERS[3];
  return CHOROPLETH_TIERS[4];
}

/** Menghasilkan label rentang angka legenda yang informatif untuk skala aktif. */
export function getLegendRangeLabel(
  level: ChoroplethTier["level"],
  maxValue: number,
): string {
  if (level === 0 || maxValue <= 0) return "0";
  const t1 = Math.max(1, Math.round(maxValue * 0.22));
  const t2 = Math.max(t1 + 1, Math.round(maxValue * 0.48));
  const t3 = Math.max(t2 + 1, Math.round(maxValue * 0.76));

  const fmtRange = (start: number, end: number) =>
    start === end
      ? start.toLocaleString("id-ID")
      : `${start.toLocaleString("id-ID")}–${end.toLocaleString("id-ID")}`;

  switch (level) {
    case 1:
      return fmtRange(1, t1);
    case 2:
      return fmtRange(t1 + 1, t2);
    case 3:
      return fmtRange(t2 + 1, t3);
    case 4:
      return `>${t3.toLocaleString("id-ID")}`;
  }
}

export function formatAnggotaCount(count: number): string {
  return count.toLocaleString("id-ID");
}
