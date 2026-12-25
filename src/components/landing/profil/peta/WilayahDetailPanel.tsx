"use client";

import React, { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatAnggotaCount, getChoroplethTier } from "./choropleth";
import type { DpdWilayahStat } from "./types";

interface WilayahDetailPanelProps {
  activeDpd: DpdWilayahStat;
  totalNationalAnggota: number;
  selectedRegencyCode: string | null;
  hoveredCode: string | null;
  onSelectRegency: (regencyCode: string | null) => void;
  onHoverCode: (code: string | null) => void;
}

/**
 * Daftar DPC bergaya editorial minimalis (tanpa progress bar tebal & tanpa kotak berat).
 * Hanya tampil saat mode drill-down DPD aktif, tersinkronisasi dua arah dengan peta provinsi.
 */
export function WilayahDetailPanel({
  activeDpd,
  totalNationalAnggota,
  selectedRegencyCode,
  hoveredCode,
  onSelectRegency,
  onHoverCode,
}: WilayahDetailPanelProps) {
  const [query, setQuery] = useState("");

  const [prevCode, setPrevCode] = useState(activeDpd.kodeProvinsi);
  if (activeDpd.kodeProvinsi !== prevCode) {
    setPrevCode(activeDpd.kodeProvinsi);
    setQuery("");
  }

  const filteredDpc = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeDpd.dpcList;
    return activeDpd.dpcList.filter((item) =>
      item.namaDpc.toLowerCase().includes(q),
    );
  }, [activeDpd.dpcList, query]);

  const maxCount = activeDpd.dpcList[0]?.jumlahAnggota || 1;
  const sharePct =
    totalNationalAnggota > 0
      ? ((activeDpd.jumlahAnggota / totalNationalAnggota) * 100).toFixed(1)
      : "0.0";

  return (
    <aside
      aria-label={`Rincian DPC ${activeDpd.namaDpd}`}
      className="flex h-full flex-col border-t border-border/60 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
    >
      {/* 1. Ringkasan DPD Bergaya Editorial */}
      <div className="space-y-4 pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            Rincian Wilayah
          </p>
          <h3 className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {activeDpd.namaDpd}
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-4 border-y border-border/60 py-3.5">
          <div>
            <p className="font-mono text-lg font-bold tabular-nums text-foreground sm:text-xl">
              {formatAnggotaCount(activeDpd.jumlahAnggota)}
            </p>
            <p className="text-[11px] text-muted-foreground">Anggota</p>
          </div>
          <div>
            <p className="font-mono text-lg font-bold tabular-nums text-foreground sm:text-xl">
              {activeDpd.jumlahDpcAktif}
              <span className="text-xs font-normal text-muted-foreground">
                /{activeDpd.totalKabupaten}
              </span>
            </p>
            <p className="text-[11px] text-muted-foreground">DPC Aktif</p>
          </div>
          <div>
            <p className="font-mono text-lg font-bold tabular-nums text-foreground sm:text-xl">
              {sharePct}%
            </p>
            <p className="text-[11px] text-muted-foreground">Nasional</p>
          </div>
        </div>

        {/* Hairline Search Input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari DPC kabupaten / kota..."
            aria-label="Cari DPC kabupaten atau kota"
            className="h-9 w-full rounded-xl border border-transparent bg-dashboard-surface pl-8.5 pr-8 text-xs text-foreground placeholder:text-muted-foreground/75 outline-none transition-colors focus-visible:border-primary/40 focus-visible:bg-card dark:border-transparent dark:bg-card dark:focus-visible:border-primary/50"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Daftar DPC Bersih (Hairline Dividers, Tanpa Progress Bar Tebal) */}
      <div
        role="region"
        aria-label={`Daftar DPC di ${activeDpd.namaDpd}`}
        tabIndex={0}
        data-lenis-prevent
        data-lenis-prevent-wheel
        data-lenis-prevent-touch
        className="max-h-[340px] flex-1 overflow-y-auto overscroll-contain pr-1 lg:max-h-[380px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {filteredDpc.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted-foreground">
            DPC &ldquo;{query}&rdquo; tidak ditemukan.
          </p>
        ) : (
          <ul className="divide-y divide-border/50">
            {filteredDpc.map((dpc, idx) => {
              const isHovered = hoveredCode === dpc.kodeKabupaten;
              const isSelected = selectedRegencyCode === dpc.kodeKabupaten;
              const tier = getChoroplethTier(dpc.jumlahAnggota, maxCount);

              return (
                <li key={dpc.kodeKabupaten}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      onSelectRegency(isSelected ? null : dpc.kodeKabupaten)
                    }
                    onMouseEnter={() => onHoverCode(dpc.kodeKabupaten)}
                    onMouseLeave={() => onHoverCode(null)}
                    onFocus={() => onHoverCode(dpc.kodeKabupaten)}
                    onBlur={() => onHoverCode(null)}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                      isSelected
                        ? "bg-primary/10 text-foreground"
                        : isHovered
                          ? "bg-muted/50 text-foreground"
                          : "hover:bg-muted/35",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn("size-2 shrink-0 rounded-full", tier.swatchClass)}
                        aria-hidden="true"
                      />
                      <span className="w-5 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                        {idx + 1}.
                      </span>
                      <span className="truncate text-xs font-medium text-foreground sm:text-[13px]">
                        {dpc.namaDpc}
                      </span>
                    </div>

                    <span
                      className={cn(
                        "shrink-0 font-mono text-xs font-semibold tabular-nums",
                        dpc.jumlahAnggota > 0
                          ? "text-foreground"
                          : "text-muted-foreground/60",
                      )}
                    >
                      {formatAnggotaCount(dpc.jumlahAnggota)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
