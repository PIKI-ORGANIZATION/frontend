"use client";

import React, {
  useMemo,
  useRef,
  useState,
  useEffect,
  useCallback,
} from "react";
import { geoMercator, geoPath } from "d3";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowLeft, ChevronRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  CHOROPLETH_TIERS,
  formatAnggotaCount,
  getChoroplethTier,
  getLegendRangeLabel,
} from "./choropleth";
import type {
  DpdWilayahStat,
  GeoRegionCollection,
  WilayahStatsDataset,
} from "./types";

const NATIONAL_WIDTH = 1040;
const NATIONAL_HEIGHT = 430;
const DRILLDOWN_WIDTH = 720;
const DRILLDOWN_HEIGHT = 460;

interface IndonesiaMapCanvasProps {
  dataset: WilayahStatsDataset;
  provincesGeo: GeoRegionCollection | null;
  regenciesGeo: GeoRegionCollection | null;
  isLoadingProvinces: boolean;
  isLoadingRegencies: boolean;
  errorMessage: string | null;
  selectedProvinceCode: string | null;
  selectedRegencyCode: string | null;
  hoveredCode: string | null;
  onSelectProvince: (provinceCode: string) => void;
  onSelectRegency: (regencyCode: string | null) => void;
  onBackToNational: () => void;
  onHoverCode: (code: string | null) => void;
  onPrefetchProvince: (provinceCode: string) => void;
}

interface PointerPos {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Kanvas peta siluet vektor Indonesia frameless (tanpa kotak card, langsung menyatu
 * dengan bg-white / dark:bg-background). Mendukung drill-down DPD → DPC, pencarian
 * lompat cepat ke provinsi, tooltip adaptif, keyboard navigation, & reduced-motion.
 */
export function IndonesiaMapCanvas({
  dataset,
  provincesGeo,
  regenciesGeo,
  isLoadingProvinces,
  isLoadingRegencies,
  errorMessage,
  selectedProvinceCode,
  selectedRegencyCode,
  hoveredCode,
  onSelectProvince,
  onSelectRegency,
  onBackToNational,
  onHoverCode,
  onPrefetchProvince,
}: IndonesiaMapCanvasProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [pointerPos, setPointerPos] = useState<PointerPos | null>(null);

  const isDrillDown = Boolean(selectedProvinceCode);
  const activeDpd: DpdWilayahStat | null = selectedProvinceCode
    ? (dataset.dpdByCode[selectedProvinceCode] ?? null)
    : null;

  const viewWidth = isDrillDown ? DRILLDOWN_WIDTH : NATIONAL_WIDTH;
  const viewHeight = isDrillDown ? DRILLDOWN_HEIGHT : NATIONAL_HEIGHT;

  // Tekan Escape untuk kembali ke tampilan Nasional saat sedang drill-down
  useEffect(() => {
    if (!isDrillDown) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onBackToNational();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrillDown, onBackToNational]);

  const activeCollection = isDrillDown ? regenciesGeo : provincesGeo;
  const isLoadingMap = isDrillDown ? isLoadingRegencies : isLoadingProvinces;

  const provinceJumpOptions = useMemo(
    () =>
      dataset.dpdList.map((dpd) => ({
        value: dpd.kodeProvinsi,
        label: dpd.namaProvinsi,
        subLabel: `${formatAnggotaCount(dpd.jumlahAnggota)} anggota · ${dpd.jumlahDpcAktif} DPC`,
        searchKey: `${dpd.namaProvinsi} ${dpd.namaDpd}`,
      })),
    [dataset.dpdList],
  );

  const maxActiveValue = useMemo(() => {
    if (isDrillDown && activeDpd) {
      return activeDpd.dpcList.reduce(
        (max, d) => (d.jumlahAnggota > max ? d.jumlahAnggota : max),
        0,
      );
    }
    return dataset.dpdList.reduce(
      (max, d) => (d.jumlahAnggota > max ? d.jumlahAnggota : max),
      0,
    );
  }, [isDrillDown, activeDpd, dataset.dpdList]);

  const renderedPaths = useMemo(() => {
    if (!activeCollection || activeCollection.features.length === 0) return [];

    const padX = isDrillDown ? 36 : 12;
    const padY = isDrillDown ? 28 : 14;
    const projection = geoMercator().fitExtent(
      [
        [padX, padY],
        [viewWidth - padX, viewHeight - padY],
      ],
      activeCollection,
    );
    const pathGenerator = geoPath().projection(projection);

    return activeCollection.features
      .map((feat) => {
        const d = pathGenerator(feat);
        if (!d) return null;
        const code = feat.properties.code;
        const name = feat.properties.name;
        const count = isDrillDown
          ? (dataset.dpcByCode[code]?.jumlahAnggota ?? 0)
          : (dataset.dpdByCode[code]?.jumlahAnggota ?? 0);
        const tier = getChoroplethTier(count, maxActiveValue);
        return { code, name, d, count, tier };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [
    activeCollection,
    isDrillDown,
    viewWidth,
    viewHeight,
    dataset.dpdByCode,
    dataset.dpcByCode,
    maxActiveValue,
  ]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse" || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      setPointerPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
      });
    },
    [],
  );

  const handlePointerLeave = useCallback(() => {
    setPointerPos(null);
    onHoverCode(null);
  }, [onHoverCode]);

  const tooltipData = useMemo(() => {
    if (!hoveredCode) return null;
    if (isDrillDown) {
      const dpc = dataset.dpcByCode[hoveredCode];
      if (!dpc) return null;
      return {
        badge: "DPC Kab / Kota",
        title: dpc.namaDpc,
        count: dpc.jumlahAnggota,
        subtitle: dpc.statusAktif
          ? "DPC aktif di wilayah ini"
          : "Belum ada anggota terdaftar",
      };
    }
    const dpd = dataset.dpdByCode[hoveredCode];
    if (!dpd) return null;
    return {
      badge: "DPD Provinsi",
      title: dpd.namaDpd,
      count: dpd.jumlahAnggota,
      subtitle: `${dpd.jumlahDpcAktif}/${dpd.totalKabupaten} DPC aktif`,
    };
  }, [hoveredCode, isDrillDown, dataset.dpdByCode, dataset.dpcByCode]);

  const tooltipStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!pointerPos) return undefined;
    const { x, y, width, height } = pointerPos;
    const tooltipW = 204;
    const tooltipH = 78;
    const left = Math.min(
      Math.max(8, x + 16),
      Math.max(8, width - tooltipW - 8),
    );
    const top =
      y + 16 + tooltipH > height
        ? Math.max(8, y - tooltipH - 12)
        : Math.max(8, y + 16);
    return {
      transform: `translate3d(${left}px, ${top}px, 0)`,
    };
  }, [pointerPos]);

  const topHighlights = useMemo(
    () => dataset.dpdList.filter((d) => d.jumlahAnggota > 0).slice(0, 4),
    [dataset.dpdList],
  );

  const liveAnnouncement =
    isDrillDown && activeDpd
      ? `Menampilkan peta ${activeDpd.namaDpd} dengan ${activeDpd.dpcList.length} kabupaten dan kota, total ${formatAnggotaCount(activeDpd.jumlahAnggota)} anggota.`
      : `Menampilkan peta nasional Indonesia dengan ${dataset.summary.totalProvinsi} provinsi.`;

  return (
    <div className="flex flex-col">
      {/* 1. Minimal Editorial Toolbar (tanpa kotak card) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Navigasi level peta"
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm"
        >
          {isDrillDown ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onBackToNational}
                className="mr-1 h-8 cursor-pointer gap-1.5 rounded-full px-3 text-xs"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Nasional</span>
              </Button>
              <ChevronRight
                className="size-3.5 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
              <span className="font-semibold text-foreground">
                {activeDpd?.namaDpd}
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span>
                Pilih provinsi di peta atau cari langsung untuk melihat sebaran
                DPC
              </span>
            </span>
          )}
        </nav>

        {/* Lompat Cepat ke Provinsi (memudahkan akses provinsi kecil seperti DKI/Bali/DIY & mobile) */}
        <div className="w-full sm:w-64">
          <SearchableSelect
            value={selectedProvinceCode ?? ""}
            onValueChange={(val) => {
              if (val) onSelectProvince(val);
            }}
            options={provinceJumpOptions}
            placeholder="Cari & pilih DPD provinsi..."
            searchPlaceholder="Ketik nama provinsi..."
            emptyMessage="Provinsi tidak ditemukan."
            icon={<MapPin className="size-3.5 text-muted-foreground" />}
            triggerClassName="h-9 rounded-full border-border/80 bg-transparent px-3.5 text-xs hover:bg-muted/40"
          />
        </div>
      </div>

      {/* Live region untuk screen reader */}
      <div role="status" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* 2. Kanvas SVG Peta Siluet Murni — Langsung di Atas Background */}
      <div
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn(
          "relative flex items-center justify-center overflow-visible py-6 sm:py-8",
          isDrillDown
            ? "min-h-[300px] sm:min-h-[420px]"
            : "min-h-[260px] sm:min-h-[420px] lg:min-h-[470px]",
        )}
      >
        {isLoadingMap ? (
          <div className="flex w-full max-w-3xl flex-col items-center justify-center gap-3 py-12">
            <Skeleton className="h-60 w-full rounded-2xl sm:h-72" />
            <span className="text-xs text-muted-foreground">
              {isDrillDown
                ? `Memuat batas wilayah DPC ${activeDpd?.namaProvinsi ?? ""}...`
                : "Memuat peta wilayah Indonesia..."}
            </span>
          </div>
        ) : errorMessage ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-center text-xs text-destructive">
            {errorMessage}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedProvinceCode ?? "national"}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: isDrillDown ? 0.96 : 1.02 }
              }
              animate={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
              }
              exit={{ opacity: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0.12 : 0.24,
                ease: "easeOut",
              }}
              className="w-full"
            >
              <svg
                viewBox={`0 0 ${viewWidth} ${viewHeight}`}
                role="img"
                aria-label={
                  isDrillDown && activeDpd
                    ? `Peta sebaran anggota DPC di ${activeDpd.namaDpd}`
                    : "Peta sebaran anggota PIKI di 38 DPD Provinsi Indonesia"
                }
                className={cn(
                  "h-auto w-full select-none overflow-visible",
                  isDrillDown ? "max-h-[460px]" : "max-h-[490px]",
                )}
              >
                <g strokeLinejoin="round" strokeLinecap="round">
                  {renderedPaths.map((item) => {
                    const isHovered = hoveredCode === item.code;
                    const isSelected =
                      isDrillDown && selectedRegencyCode === item.code;
                    const isDimmed =
                      Boolean(hoveredCode) && !isHovered && !isSelected;

                    return (
                      <path
                        key={item.code}
                        d={item.d}
                        role="button"
                        tabIndex={0}
                        aria-label={
                          isDrillDown
                            ? `${item.name}: ${formatAnggotaCount(item.count)} anggota`
                            : `DPD ${item.name}: ${formatAnggotaCount(item.count)} anggota. Tekan Enter untuk melihat DPC.`
                        }
                        aria-pressed={isSelected || undefined}
                        onMouseEnter={() => {
                          onHoverCode(item.code);
                          if (!isDrillDown) onPrefetchProvince(item.code);
                        }}
                        onFocus={() => {
                          setPointerPos(null);
                          onHoverCode(item.code);
                          if (!isDrillDown) onPrefetchProvince(item.code);
                        }}
                        onBlur={() => onHoverCode(null)}
                        onClick={() => {
                          if (!isDrillDown) {
                            onSelectProvince(item.code);
                          } else {
                            onSelectRegency(
                              selectedRegencyCode === item.code
                                ? null
                                : item.code,
                            );
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            if (!isDrillDown) {
                              onSelectProvince(item.code);
                            } else {
                              onSelectRegency(
                                selectedRegencyCode === item.code
                                  ? null
                                  : item.code,
                              );
                            }
                          }
                        }}
                        className={cn(
                          "cursor-pointer outline-none transition-[fill,opacity] duration-200 ease-out focus-visible:stroke-primary focus-visible:stroke-[1.5px]",
                          isDrillDown
                            ? "stroke-white stroke-[0.9px] dark:stroke-background"
                            : "stroke-white stroke-[0.65px] dark:stroke-background",
                          isHovered || isSelected
                            ? "fill-[#0b59a1] opacity-100 dark:fill-[#60a5fa]"
                            : isDimmed
                              ? cn(item.tier.fillClass, "opacity-70")
                              : cn(item.tier.fillClass, "opacity-100"),
                        )}
                      />
                    );
                  })}
                </g>
              </svg>
            </motion.div>
          </AnimatePresence>
        )}

        {/* Floating Tooltip — Minimal Editorial */}
        {tooltipData && !isLoadingMap && (
          <div
            aria-hidden="true"
            style={tooltipStyle}
            className={cn(
              "pointer-events-none z-20 min-w-[180px] max-w-[220px] rounded-lg border border-border/80 bg-popover/95 px-3 py-2 text-popover-foreground backdrop-blur-md shadow-sm",
              pointerPos ? "absolute left-0 top-0" : "absolute right-2 top-4",
            )}
          >
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              {tooltipData.badge}
            </p>
            <p className="mt-0.5 truncate text-xs font-semibold text-foreground sm:text-sm">
              {tooltipData.title}
            </p>
            <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-border/50 pt-1">
              <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                {formatAnggotaCount(tooltipData.count)}{" "}
                <span className="font-sans text-[11px] font-normal text-muted-foreground">
                  anggota
                </span>
              </span>
              <span className="shrink-0 text-[10px] text-muted-foreground">
                {tooltipData.subtitle}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 3. Editorial Footer: Legenda Minimal + Quick Access Top Wilayah (Mode Nasional) */}
      <div className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          aria-label="Legenda skala kepadatan anggota"
          className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] text-muted-foreground"
        >
          {CHOROPLETH_TIERS.map((tier) => (
            <span key={tier.level} className="inline-flex items-center gap-1.5">
              <span
                className={cn("size-2.5 rounded-[3px]", tier.swatchClass)}
                aria-hidden="true"
              />
              <span className="font-mono tabular-nums">
                {getLegendRangeLabel(tier.level, maxActiveValue)}
              </span>
            </span>
          ))}
        </div>

        {!isDrillDown ? (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {topHighlights.map((dpd) => (
              <button
                key={dpd.kodeProvinsi}
                type="button"
                onClick={() => onSelectProvince(dpd.kodeProvinsi)}
                onMouseEnter={() => {
                  onHoverCode(dpd.kodeProvinsi);
                  onPrefetchProvince(dpd.kodeProvinsi);
                }}
                onMouseLeave={() => onHoverCode(null)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  hoveredCode === dpd.kodeProvinsi
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground",
                )}
              >
                <span>{dpd.namaProvinsi}</span>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {formatAnggotaCount(dpd.jumlahAnggota)}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <span className="text-[11px] text-muted-foreground">
            Tekan{" "}
            <kbd className="rounded border border-border/80 px-1 py-0.5 font-mono text-[10px]">
              Esc
            </kbd>{" "}
            untuk kembali ke Nasional
          </span>
        )}
      </div>
    </div>
  );
}
