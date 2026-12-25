"use client";

import { useMemo } from "react";
import { dashboardSelectTriggerClass } from "@/components/dashboard/ui/dashboard-primitives";
import {
  SearchableSelect,
  type SearchableOption,
} from "@/components/ui/searchable-select";

interface GaleriCategoryFilterProps {
  categories: readonly string[] | string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
}

export function GaleriCategoryFilter({
  categories,
  selectedCategory,
  onSelectCategory,
}: GaleriCategoryFilterProps) {
  const options = useMemo<SearchableOption[]>(
    () =>
      categories.map((cat) => ({
        value: cat,
        label: cat,
      })),
    [categories],
  );

  return (
    <SearchableSelect
      value={selectedCategory}
      onValueChange={onSelectCategory}
      options={options}
      placeholder="Semua Kegiatan"
      searchPlaceholder="Cari kategori kegiatan..."
      emptyMessage="Kegiatan tidak ditemukan."
      triggerClassName={dashboardSelectTriggerClass}
    />
  );
}
