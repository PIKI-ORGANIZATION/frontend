"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { usePublicWilayahStats } from "./peta/usePublicWilayahStats";
import { useIndonesiaGeo } from "./peta/useIndonesiaGeo";
import { IndonesiaMapCanvas } from "./peta/IndonesiaMapCanvas";
import { WilayahDetailPanel } from "./peta/WilayahDetailPanel";

interface InlineStatProps {
  end: number;
  label: string;
}

function InlineStat({ end, label }: InlineStatProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  const prefersReducedMotion = useReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView || prefersReducedMotion) return;

    let startTimestamp = 0;
    const duration = 1300;
    let rafId = 0;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(ease * end));

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setCount(end);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isInView, end, prefersReducedMotion]);

  const displayCount = prefersReducedMotion ? end : count;

  return (
    <div ref={ref} className="min-w-0">
      <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-foreground sm:text-3xl lg:text-4xl">
        {displayCount.toLocaleString("id-ID")}
      </p>
      <p className="mt-1 text-xs font-medium text-muted-foreground sm:text-[13px]">
        {label}
      </p>
    </div>
  );
}

export function StatistikSection() {
  const { dataset } = usePublicWilayahStats();

  const [selectedProvinceCode, setSelectedProvinceCode] = useState<
    string | null
  >(null);
  const [selectedRegencyCode, setSelectedRegencyCode] = useState<string | null>(
    null,
  );
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  const {
    provincesGeo,
    isLoadingProvinces,
    provincesError,
    regenciesGeo,
    isLoadingRegencies,
    regenciesError,
    prefetchProvince,
  } = useIndonesiaGeo(selectedProvinceCode);

  const handleSelectProvince = useCallback((provinceCode: string) => {
    setSelectedProvinceCode(provinceCode);
    setSelectedRegencyCode(null);
    setHoveredCode(null);
  }, []);

  const handleBackToNational = useCallback(() => {
    setSelectedProvinceCode(null);
    setSelectedRegencyCode(null);
    setHoveredCode(null);
  }, []);

  const activeDpd = selectedProvinceCode
    ? (dataset.dpdByCode[selectedProvinceCode] ?? null)
    : null;
  const mapError = selectedProvinceCode ? regenciesError : provincesError;

  return (
    <section
      aria-labelledby="jejak-langkah-heading"
      className="relative overflow-hidden bg-card dark:bg-background px-6 py-20 md:px-12 md:py-28"
    >
      <div className="relative z-10 mx-auto max-w-7xl space-y-10 md:space-y-12">
        {/* 1. Split Editorial Header: Judul Kiri · Statistik Kanan */}
        <div className="flex flex-col gap-8 border-b border-border/60 pb-8 lg:flex-row lg:items-end lg:justify-between md:pb-10">
          <div className="max-w-xl">
            <motion.h2
              id="jejak-langkah-heading"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.06 }}
              className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl"
            >
              Jejak Langkah PIKI
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.12 }}
              className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base"
            >
              Persebaran anggota Persatuan Intelegensia Kristen Indonesia dari
              tingkat DPD provinsi hingga DPC kabupaten/kota di seluruh
              nusantara.
            </motion.p>
          </div>

          <div className="grid grid-cols-3 gap-6 sm:gap-10 lg:shrink-0 lg:border-l lg:border-border/60 lg:pl-10">
            <InlineStat
              end={dataset.summary.totalAnggota}
              label="Total Anggota"
            />
            <InlineStat
              end={dataset.summary.totalDpdAktif}
              label="DPD Provinsi"
            />
            <InlineStat
              end={dataset.summary.totalDpcAktif}
              label="DPC Kab / Kota"
            />
          </div>
        </div>

        {/* 2. Peta Frameless (Full-Width di Mode Nasional, Split Editorial saat Drill-Down DPD) */}
        {activeDpd ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <IndonesiaMapCanvas
                dataset={dataset}
                provincesGeo={provincesGeo}
                regenciesGeo={regenciesGeo}
                isLoadingProvinces={isLoadingProvinces}
                isLoadingRegencies={isLoadingRegencies}
                errorMessage={mapError}
                selectedProvinceCode={selectedProvinceCode}
                selectedRegencyCode={selectedRegencyCode}
                hoveredCode={hoveredCode}
                onSelectProvince={handleSelectProvince}
                onSelectRegency={setSelectedRegencyCode}
                onBackToNational={handleBackToNational}
                onHoverCode={setHoveredCode}
                onPrefetchProvince={prefetchProvince}
              />
            </div>

            <div className="lg:col-span-5">
              <WilayahDetailPanel
                activeDpd={activeDpd}
                totalNationalAnggota={dataset.summary.totalAnggota}
                selectedRegencyCode={selectedRegencyCode}
                hoveredCode={hoveredCode}
                onSelectRegency={setSelectedRegencyCode}
                onHoverCode={setHoveredCode}
              />
            </div>
          </div>
        ) : (
          <IndonesiaMapCanvas
            dataset={dataset}
            provincesGeo={provincesGeo}
            regenciesGeo={regenciesGeo}
            isLoadingProvinces={isLoadingProvinces}
            isLoadingRegencies={isLoadingRegencies}
            errorMessage={mapError}
            selectedProvinceCode={selectedProvinceCode}
            selectedRegencyCode={selectedRegencyCode}
            hoveredCode={hoveredCode}
            onSelectProvince={handleSelectProvince}
            onSelectRegency={setSelectedRegencyCode}
            onBackToNational={handleBackToNational}
            onHoverCode={setHoveredCode}
            onPrefetchProvince={prefetchProvince}
          />
        )}
      </div>
    </section>
  );
}
