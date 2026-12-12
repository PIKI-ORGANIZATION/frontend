"use client";

import { useState, useEffect, useCallback } from "react";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { GeoRegionCollection, GeoRegionProperties } from "./types";

// In-memory module cache agar provinsi yang pernah dikunjungi langsung tampil instan (0 ms)
let provincesCache: GeoRegionCollection | null = null;
const regenciesCache = new Map<string, GeoRegionCollection>();

function parseTopoToCollection(topology: Topology): GeoRegionCollection {
  const firstKey = Object.keys(topology.objects)[0];
  const geoObj = topology.objects[firstKey] as GeometryCollection<GeoRegionProperties>;
  return feature(topology, geoObj) as GeoRegionCollection;
}

export function useIndonesiaGeo(selectedProvinceCode: string | null) {
  const [provincesGeo, setProvincesGeo] = useState<GeoRegionCollection | null>(
    () => provincesCache,
  );
  const [provincesError, setProvincesError] = useState<string | null>(null);

  const [regenciesByCode, setRegenciesByCode] = useState<
    Record<string, GeoRegionCollection>
  >(() => Object.fromEntries(regenciesCache.entries()));
  const [regencyErrorByCode, setRegencyErrorByCode] = useState<
    Record<string, string>
  >({});

  // 1. Load peta nasional 38 provinsi sekali saja
  useEffect(() => {
    if (provincesCache) return;

    let cancelled = false;

    fetch("/geo/indonesia-provinces.topo.json")
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat peta provinsi Indonesia.");
        return res.json() as Promise<Topology>;
      })
      .then((topo) => {
        if (cancelled) return;
        const parsed = parseTopoToCollection(topo);
        provincesCache = parsed;
        setProvincesGeo(parsed);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setProvincesError(
          err instanceof Error ? err.message : "Gagal memuat peta nasional.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Lazy-load batas kabupaten/kota hanya saat 1 provinsi dipilih (drill-down)
  useEffect(() => {
    if (!selectedProvinceCode || regenciesCache.has(selectedProvinceCode)) {
      return;
    }

    let cancelled = false;
    const code = selectedProvinceCode;

    fetch(`/geo/regencies/${encodeURIComponent(code)}.topo.json`)
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat peta DPC kabupaten/kota.");
        return res.json() as Promise<Topology>;
      })
      .then((topo) => {
        if (cancelled) return;
        const parsed = parseTopoToCollection(topo);
        regenciesCache.set(code, parsed);
        setRegenciesByCode((prev) => ({ ...prev, [code]: parsed }));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setRegencyErrorByCode((prev) => ({
          ...prev,
          [code]:
            err instanceof Error
              ? err.message
              : "Gagal memuat data wilayah DPC.",
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProvinceCode]);

  const prefetchProvince = useCallback((provinceCode: string) => {
    if (!provinceCode || regenciesCache.has(provinceCode)) return;
    fetch(`/geo/regencies/${encodeURIComponent(provinceCode)}.topo.json`)
      .then((res) => (res.ok ? (res.json() as Promise<Topology>) : null))
      .then((topo) => {
        if (topo && !regenciesCache.has(provinceCode)) {
          const parsed = parseTopoToCollection(topo);
          regenciesCache.set(provinceCode, parsed);
          setRegenciesByCode((prev) => ({ ...prev, [provinceCode]: parsed }));
        }
      })
      .catch(() => {
        // Ignore silent prefetch errors
      });
  }, []);

  const isLoadingProvinces = !provincesGeo && !provincesError;
  const regenciesGeo = selectedProvinceCode
    ? (regenciesByCode[selectedProvinceCode] ?? null)
    : null;
  const regenciesError = selectedProvinceCode
    ? (regencyErrorByCode[selectedProvinceCode] ?? null)
    : null;
  const isLoadingRegencies = Boolean(
    selectedProvinceCode && !regenciesGeo && !regenciesError,
  );

  return {
    provincesGeo,
    isLoadingProvinces,
    provincesError,
    regenciesGeo,
    isLoadingRegencies,
    regenciesError,
    prefetchProvince,
  };
}
