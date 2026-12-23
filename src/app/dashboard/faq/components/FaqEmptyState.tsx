"use client";

import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Keadaan kosong di dalam unified card: bedakan "belum ada data" dan "filter tidak cocok". */
export function FaqEmptyState({
  hasActiveFilters,
  onResetFilters,
}: {
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-dashboard-surface text-muted-foreground/70 dark:bg-muted/60">
        <HelpCircle className="size-5" aria-hidden="true" />
      </div>
      <p className="mt-1 text-sm font-semibold text-foreground">
        {hasActiveFilters ? "Tidak ada FAQ yang cocok" : "Belum ada FAQ"}
      </p>
      <p className="max-w-sm text-[13px] text-muted-foreground">
        {hasActiveFilters
          ? "Coba ubah kata kunci, kategori, wilayah, atau status yang sedang dipilih."
          : "Klik tombol Tambah FAQ untuk membuat pertanyaan pertama."}
      </p>
      {hasActiveFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onResetFilters}
          className="mt-2 h-9 cursor-pointer rounded-full bg-dashboard-surface px-4 text-[13px] hover:bg-muted"
        >
          Reset Filter
        </Button>
      )}
    </div>
  );
}
