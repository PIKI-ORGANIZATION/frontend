"use client";

import { SkeletonList } from "@/components/ui/skeleton-presets";
import { FaqCard } from "./FaqCard";
import { FaqEmptyState } from "./FaqEmptyState";
import { FaqListViewProps, resolveCabangLabel } from "./faq-view.types";

/** Daftar compact FAQ (skeleton shimmer → kosong → daftar baris expandable). */
export function FaqCardList({
  items,
  isLoading,
  hasActiveFilters,
  onResetFilters,
  cabangNameMap,
  canWriteItem,
  permissions,
  handlers,
}: FaqListViewProps) {
  if (isLoading) {
    return (
      <div className="p-4 sm:p-5">
        <SkeletonList
          count={5}
          label="Memuat daftar FAQ…"
          className="space-y-3"
          cardProps={{ badgeCount: 2, lines: 1, showActions: false }}
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <FaqEmptyState
        hasActiveFilters={hasActiveFilters}
        onResetFilters={onResetFilters}
      />
    );
  }

  return (
    <div className="divide-y divide-border/40">
      {items.map((item) => (
        <FaqCard
          key={item.uuid}
          item={item}
          cabangLabel={resolveCabangLabel(item, cabangNameMap)}
          canWrite={canWriteItem(item)}
          permissions={permissions}
          handlers={handlers}
        />
      ))}
    </div>
  );
}
