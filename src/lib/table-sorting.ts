import { Row } from "@tanstack/react-table";

/**
 * Collator bahasa Indonesia yang stabil & natural (numeric: true)
 * untuk pengurutan teks pada kolom tabel sesuai Modern Web Guidance.
 */
export const idCollator = new Intl.Collator("id", {
  numeric: true,
  sensitivity: "base",
});

/** SortingFn generik untuk nilai teks/string (case-insensitive & natural number). */
export function collatorSortFn<TData>(
  rowA: Row<TData>,
  rowB: Row<TData>,
  columnId: string,
): number {
  const a = String(rowA.getValue(columnId) ?? "").trim();
  const b = String(rowB.getValue(columnId) ?? "").trim();
  return idCollator.compare(a, b);
}

/** SortingFn generik untuk nilai tanggal (ISO string / Date / timestamp) secara numerik. */
export function dateSortFn<TData>(
  rowA: Row<TData>,
  rowB: Row<TData>,
  columnId: string,
): number {
  const rawA = rowA.getValue(columnId);
  const rawB = rowB.getValue(columnId);

  const timeA = rawA ? Date.parse(String(rawA)) : 0;
  const timeB = rawB ? Date.parse(String(rawB)) : 0;

  const safeA = Number.isNaN(timeA) ? 0 : timeA;
  const safeB = Number.isNaN(timeB) ? 0 : timeB;

  return safeA - safeB;
}
