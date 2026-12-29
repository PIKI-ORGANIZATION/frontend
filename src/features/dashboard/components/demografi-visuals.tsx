"use client";

import React, { useMemo, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DemografiUsiaItem } from "@/types/cms";

/* ============================================================================
 * 1. InteractiveBarList (Plausible / Vercel Analytics style)
 *    Setiap baris adalah tombol interaktif dengan bar proporsional halus di
 *    belakang teks + angka & persentase langsung terbaca tanpa hover.
 *    Mendukung Cross-Filter Dimming (baris tidak terpilih meredup halus namun
 *    tetap terlihat & bisa diklik untuk multi-select).
 * ========================================================================== */

export interface BarListEntry {
  key: string;
  label: string;
  count: number;
  selected?: boolean;
  mutedTone?: boolean;
}

interface InteractiveBarListProps {
  items: BarListEntry[];
  onToggle: (key: string) => void;
  maxVisible?: number;
  emptyText?: string;
  ariaLabel: string;
}

export function InteractiveBarList({
  items,
  onToggle,
  maxVisible = 7,
  emptyText = "Belum ada data untuk ditampilkan.",
  ariaLabel,
}: InteractiveBarListProps) {
  const [expanded, setExpanded] = useState(false);

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.count, 0),
    [items],
  );
  const maxCount = useMemo(
    () => items.reduce((max, item) => Math.max(max, item.count), 0),
    [items],
  );
  const hasSelection = useMemo(
    () => items.some((item) => item.selected),
    [items],
  );

  const visibleItems = expanded ? items : items.slice(0, maxVisible);
  const hiddenCount = Math.max(0, items.length - maxVisible);

  if (items.length === 0) {
    return (
      <div className="flex min-h-[160px] items-center justify-center rounded-xl bg-dashboard-surface/65 px-4 text-center text-[13px] text-foreground/70 dark:bg-muted/30">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="space-y-1.5" role="group" aria-label={ariaLabel}>
      {visibleItems.map((item) => {
        const barPct =
          maxCount > 0 ? Math.max(item.count > 0 ? 4 : 0, (item.count / maxCount) * 100) : 0;
        const sharePct =
          total > 0 ? Math.round((item.count / total) * 1000) / 10 : 0;
        const isDimmed = hasSelection && !item.selected;

        return (
          <button
            key={item.key}
            type="button"
            role="checkbox"
            aria-checked={Boolean(item.selected)}
            onClick={() => onToggle(item.key)}
            className={cn(
              "group relative flex min-h-11 sm:min-h-10 w-full cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-xl px-3 py-2 text-left transition-all duration-150 active:scale-[0.995] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              item.selected
                ? "ring-1 ring-primary/35 dark:ring-blue-400/40"
                : "hover:bg-dashboard-surface/65 dark:hover:bg-white/[0.04]",
              isDimmed && "opacity-55 hover:opacity-95",
            )}
          >
            {/* Track & Proportional Fill Bar di belakang konten */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl bg-dashboard-surface/45 dark:bg-white/[0.025]"
            />
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-0 left-0 rounded-xl transition-[width,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                item.mutedTone
                  ? "bg-muted-foreground/15 dark:bg-white/[0.07]"
                  : item.selected
                    ? "bg-primary/16 dark:bg-blue-500/25"
                    : "bg-primary/[0.09] group-hover:bg-primary/[0.14] dark:bg-blue-400/[0.12] dark:group-hover:bg-blue-400/[0.18]",
              )}
              style={{ width: `${barPct}%` }}
            />

            {/* Label & Check Indicator */}
            <span className="relative z-10 flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-all",
                  item.selected
                    ? "border-primary bg-primary text-primary-foreground dark:border-blue-400 dark:bg-blue-500 dark:text-white"
                    : "border-border/80 bg-card/90 opacity-60 group-hover:opacity-100",
                )}
              >
                {item.selected ? (
                  <Check className="size-3" strokeWidth={2.75} />
                ) : null}
              </span>
              <span
                className={cn(
                  "truncate text-[13.5px]",
                  item.selected
                    ? "font-semibold text-foreground"
                    : "font-medium text-foreground/90",
                )}
              >
                {item.label}
              </span>
            </span>

            {/* Nilai Absolut & Persentase Langsung Terbaca */}
            <span className="relative z-10 flex shrink-0 items-baseline gap-2 font-mono tabular-nums">
              <span className="text-[13.5px] font-semibold text-foreground">
                {item.count.toLocaleString("id-ID")}
              </span>
              <span className="w-11 text-right text-[11.5px] text-foreground/65">
                {sharePct.toLocaleString("id-ID")}%
              </span>
            </span>
          </button>
        );
      })}

      {hiddenCount > 0 ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1 inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-primary transition-colors hover:bg-dashboard-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
        >
          <span>
            {expanded
              ? "Tampilkan lebih ringkas"
              : `Lihat ${hiddenCount} lainnya`}
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 transition-transform duration-150",
              expanded && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>
      ) : null}
    </div>
  );
}

/* ============================================================================
 * 2. InteractiveAgeHistogram (Airbnb + Modern Web Guidance native range slider)
 *    Histogram batang dengan angka langsung di atas tiap batang + Dual-Handle
 *    Range Slider native di bawahnya untuk geser rentang usia secara real-time.
 * ========================================================================== */

const SLIDER_MIN_AGE = 17;
const SLIDER_MAX_AGE = 70;

interface InteractiveAgeHistogramProps {
  buckets: DemografiUsiaItem[];
  usiaMin?: number;
  usiaMax?: number;
  usiaBelumDiisi?: boolean;
  onChangeAge: (next: {
    usiaMin?: number;
    usiaMax?: number;
    usiaBelumDiisi: boolean;
  }) => void;
}

export function InteractiveAgeHistogram({
  buckets,
  usiaMin,
  usiaMax,
  usiaBelumDiisi = false,
  onChangeAge,
}: InteractiveAgeHistogramProps) {
  const numericBuckets = useMemo(
    () => buckets.filter((b) => b.key !== "UNMAPPED"),
    [buckets],
  );
  const unmappedBucket = useMemo(
    () => buckets.find((b) => b.key === "UNMAPPED"),
    [buckets],
  );

  // Draft lokal saat slider digeser agar respons instan 60fps tanpa spam API
  const [draftRange, setDraftRange] = useState<[number, number] | null>(null);

  const activeMin = draftRange
    ? draftRange[0]
    : usiaMin !== undefined
      ? Math.max(SLIDER_MIN_AGE, Math.min(SLIDER_MAX_AGE, usiaMin))
      : SLIDER_MIN_AGE;
  const activeMax = draftRange
    ? draftRange[1]
    : usiaMax !== undefined
      ? Math.max(SLIDER_MIN_AGE, Math.min(SLIDER_MAX_AGE, usiaMax))
      : SLIDER_MAX_AGE;

  const hasRangeFilter =
    !usiaBelumDiisi &&
    (draftRange !== null || usiaMin !== undefined || usiaMax !== undefined);

  const maxCount = useMemo(
    () => numericBuckets.reduce((m, b) => Math.max(m, b.jumlah), 0),
    [numericBuckets],
  );

  const commitSlider = (minVal: number, maxVal: number) => {
    setDraftRange(null);
    if (minVal <= SLIDER_MIN_AGE && maxVal >= SLIDER_MAX_AGE) {
      onChangeAge({
        usiaMin: undefined,
        usiaMax: undefined,
        usiaBelumDiisi: false,
      });
      return;
    }
    onChangeAge({
      usiaMin: minVal <= SLIDER_MIN_AGE ? 0 : minVal,
      usiaMax: maxVal >= SLIDER_MAX_AGE ? undefined : maxVal,
      usiaBelumDiisi: false,
    });
  };

  const rangeSpan = SLIDER_MAX_AGE - SLIDER_MIN_AGE;
  const leftPct = ((activeMin - SLIDER_MIN_AGE) / rangeSpan) * 100;
  const rightPct = ((activeMax - SLIDER_MIN_AGE) / rangeSpan) * 100;

  return (
    <div className="space-y-4">
      {/* Batang Histogram Interaktif */}
      <div
        className="grid grid-cols-6 items-end gap-2 pt-2"
        role="group"
        aria-label="Kelompok usia anggota"
      >
        {numericBuckets.map((bucket) => {
          const bMin = bucket.min ?? 0;
          const bMax = bucket.max ?? 120;
          const overlapsRange = hasRangeFilter
            ? bMax >= activeMin && bMin <= activeMax
            : true;
          const isExactSelected =
            !usiaBelumDiisi &&
            usiaMin === (bucket.min ?? undefined) &&
            usiaMax === (bucket.max ?? undefined);

          const heightPct =
            maxCount > 0 && bucket.jumlah > 0
              ? Math.max(12, Math.round((bucket.jumlah / maxCount) * 100))
              : 4;

          const isHighlighted = !usiaBelumDiisi && overlapsRange;

          return (
            <button
              key={bucket.key}
              type="button"
              aria-pressed={isExactSelected}
              onClick={() => {
                setDraftRange(null);
                if (isExactSelected) {
                  onChangeAge({
                    usiaMin: undefined,
                    usiaMax: undefined,
                    usiaBelumDiisi: false,
                  });
                } else {
                  onChangeAge({
                    usiaMin: bucket.min ?? undefined,
                    usiaMax: bucket.max ?? undefined,
                    usiaBelumDiisi: false,
                  });
                }
              }}
              className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 transition-colors hover:bg-dashboard-surface/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {/* Angka langsung di atas batang */}
              <span
                className={cn(
                  "font-mono text-xs font-semibold tabular-nums transition-opacity",
                  bucket.jumlah === 0
                    ? "text-foreground/35"
                    : isHighlighted
                      ? "text-foreground"
                      : "text-foreground/45",
                )}
              >
                {bucket.jumlah.toLocaleString("id-ID")}
              </span>

              {/* Wadah tinggi batang tetap agar tidak lompat */}
              <div className="flex h-28 w-full items-end justify-center px-1">
                <div
                  className={cn(
                    "w-full max-w-[36px] rounded-t-lg transition-[height,background-color,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    bucket.jumlah === 0
                      ? "bg-border/45"
                      : isHighlighted
                        ? "bg-primary group-hover:bg-primary/90 dark:bg-blue-500 dark:group-hover:bg-blue-400"
                        : "bg-primary/20 dark:bg-blue-400/20",
                  )}
                  style={{ height: `${heightPct}%` }}
                />
              </div>

              {/* Label kelompok usia */}
              <span
                className={cn(
                  "whitespace-nowrap font-mono text-[11px] tabular-nums transition-colors",
                  isExactSelected
                    ? "font-semibold text-primary dark:text-blue-400"
                    : isHighlighted
                      ? "font-medium text-foreground/80"
                      : "text-foreground/45",
                )}
              >
                {bucket.label.replace(" th", "")}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dual-Handle Native Range Slider (Airbnb + Modern Web Guidance) */}
      <div className="space-y-2 rounded-xl bg-dashboard-surface/70 px-3.5 py-3 dark:bg-muted/35">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground/75">
            Geser rentang usia
          </span>
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {activeMin <= SLIDER_MIN_AGE && activeMax >= SLIDER_MAX_AGE
              ? "Semua usia"
              : `${activeMin} - ${activeMax >= SLIDER_MAX_AGE ? `${SLIDER_MAX_AGE}+` : activeMax} tahun`}
          </span>
        </div>

        <div className="relative flex h-7 items-center">
          {/* Track dasar */}
          <div className="h-1.5 w-full rounded-full bg-border/80 dark:bg-white/15" />
          {/* Track aktif */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-1.5 rounded-full bg-primary dark:bg-blue-400"
            style={{
              left: `${leftPct}%`,
              width: `${Math.max(0, rightPct - leftPct)}%`,
            }}
          />

          {/* Native Range Min */}
          <input
            type="range"
            aria-label="Batas usia minimum"
            aria-valuetext={`${activeMin} tahun`}
            min={SLIDER_MIN_AGE}
            max={SLIDER_MAX_AGE}
            step={1}
            value={activeMin}
            onChange={(e) => {
              const nextMin = Math.min(Number(e.target.value), activeMax);
              setDraftRange([nextMin, activeMax]);
            }}
            onPointerUp={() => commitSlider(activeMin, activeMax)}
            onKeyUp={() => commitSlider(activeMin, activeMax)}
            className={cn(
              "pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-card [&::-webkit-slider-thumb]:shadow-sm dark:[&::-webkit-slider-thumb]:border-blue-400 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-card focus-visible:outline-none [&:focus-visible::-webkit-slider-thumb]:ring-2 [&:focus-visible::-webkit-slider-thumb]:ring-ring",
              activeMin > SLIDER_MAX_AGE - 5 ? "z-20" : "z-10",
            )}
          />

          {/* Native Range Max */}
          <input
            type="range"
            aria-label="Batas usia maksimum"
            aria-valuetext={`${activeMax} tahun`}
            min={SLIDER_MIN_AGE}
            max={SLIDER_MAX_AGE}
            step={1}
            value={activeMax}
            onChange={(e) => {
              const nextMax = Math.max(Number(e.target.value), activeMin);
              setDraftRange([activeMin, nextMax]);
            }}
            onPointerUp={() => commitSlider(activeMin, activeMax)}
            onKeyUp={() => commitSlider(activeMin, activeMax)}
            className="pointer-events-none absolute inset-0 z-10 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-card [&::-webkit-slider-thumb]:shadow-sm dark:[&::-webkit-slider-thumb]:border-blue-400 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-card focus-visible:outline-none [&:focus-visible::-webkit-slider-thumb]:ring-2 [&:focus-visible::-webkit-slider-thumb]:ring-ring"
          />
        </div>

        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-foreground/60">
          <span>{SLIDER_MIN_AGE} th</span>
          {unmappedBucket && unmappedBucket.jumlah > 0 ? (
            <button
              type="button"
              aria-pressed={usiaBelumDiisi}
              onClick={() => {
                setDraftRange(null);
                onChangeAge({
                  usiaMin: undefined,
                  usiaMax: undefined,
                  usiaBelumDiisi: !usiaBelumDiisi,
                });
              }}
              className={cn(
                "cursor-pointer rounded px-1.5 py-0.5 font-sans text-[11.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                usiaBelumDiisi
                  ? "bg-primary/15 text-primary dark:bg-blue-500/20 dark:text-blue-300"
                  : "text-foreground/65 hover:text-foreground",
              )}
            >
              Tanggal lahir kosong ({unmappedBucket.jumlah.toLocaleString("id-ID")})
            </button>
          ) : null}
          <span>{SLIDER_MAX_AGE}+ th</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. SegmentedDistributionBar
 *    Strip tersegmentasi proporsional untuk kategori ringkas (2-4 item) seperti
 *    Status KTA, Status Keanggotaan, dan Sumber Pendaftaran.
 * ========================================================================== */

export interface SegmentedEntry {
  key: string;
  label: string;
  count: number;
  color: string;
  selected?: boolean;
}

interface SegmentedDistributionBarProps {
  items: SegmentedEntry[];
  onSelect: (entry: SegmentedEntry) => void;
  emptyText?: string;
  ariaLabel: string;
}

export function SegmentedDistributionBar({
  items,
  onSelect,
  emptyText = "Belum ada data.",
  ariaLabel,
}: SegmentedDistributionBarProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const total = useMemo(
    () => items.reduce((sum, i) => sum + i.count, 0),
    [items],
  );

  if (items.length === 0 || total === 0) {
    return (
      <div className="flex min-h-[110px] items-center justify-center rounded-xl bg-dashboard-surface/65 px-4 text-center text-[13px] text-foreground/70 dark:bg-muted/30">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="space-y-3.5" role="group" aria-label={ariaLabel}>
      {/* Strip Batang Tersegmentasi */}
      <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-dashboard-surface p-0.5 dark:bg-muted/50">
        {items.map((item) => {
          const pct = (item.count / total) * 100;
          const isDimmed = hoveredKey !== null && hoveredKey !== item.key;
          return (
            <button
              key={item.key}
              type="button"
              aria-label={`${item.label}: ${item.count.toLocaleString("id-ID")} (${Math.round(pct)}%)`}
              onMouseEnter={() => setHoveredKey(item.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={() => onSelect(item)}
              className="h-full cursor-pointer rounded-full transition-[width,opacity] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{
                width: `${Math.max(pct, 2)}%`,
                backgroundColor: item.color,
                opacity: isDimmed ? 0.35 : 1,
              }}
            />
          );
        })}
      </div>

      {/* Baris Legend Tabular Klik-untuk-Filter */}
      <div className="space-y-1">
        {items.map((item) => {
          const pct = Math.round((item.count / total) * 1000) / 10;
          const isDimmed = hoveredKey !== null && hoveredKey !== item.key;
          return (
            <button
              key={item.key}
              type="button"
              onMouseEnter={() => setHoveredKey(item.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={() => onSelect(item)}
              className={cn(
                "flex min-h-10 sm:min-h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-all hover:bg-dashboard-surface/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-white/[0.04]",
                item.selected &&
                  "bg-primary/10 ring-1 ring-primary/30 dark:bg-blue-500/15 dark:ring-blue-400/35",
                isDimmed && "opacity-55",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate text-[13px] font-medium text-foreground">
                  {item.label}
                </span>
              </span>

              <span className="flex shrink-0 items-baseline gap-2 font-mono tabular-nums">
                <span className="text-[13px] font-semibold text-foreground">
                  {item.count.toLocaleString("id-ID")}
                </span>
                <span className="w-11 text-right text-[11.5px] text-foreground/65">
                  {pct.toLocaleString("id-ID")}%
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
