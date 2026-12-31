"use client";

import { useMemo } from "react";
import { useDpdList } from "@/features/wilayah/hooks/useWilayah";
import {
  useMasterProvinsi,
  useRegisteredDpcList,
} from "@/hooks/api/useWilayah";
import { isSuperAdmin } from "@/lib/rbac";
import type { UserPayload } from "@/lib/utils";
import type {
  CabangDpcOption,
  CabangDpdOption,
  WilayahProvinsiOption,
} from "@/components/dashboard/filters/wilayah-cabang-filters";

export interface WilayahFilterParams {
  kodeProvinsi?: string;
  provinsi?: string;
  kodeKabupaten?: string;
  dpc?: string;
  label?: string;
}

/**
 * Mengurai value terstruktur dari dropdown filter Wilayah (`ALL`, `dpd:...`, `dpc:...`)
 * menjadi parameter query API yang aman bahkan bila `kode_kabupaten` / `kode_provinsi`
 * pada tabel `dpd_dpc` bernilai null (mis. Kota Jakarta Selatan).
 */
export function parseWilayahFilterValue(value: string): WilayahFilterParams {
  if (!value || value === "ALL") return {};

  if (value.startsWith("dpd:")) {
    const raw = value.slice(4);
    const [kodeProvinsi = "", namaDpd = ""] = raw.split("|");
    return {
      kodeProvinsi: kodeProvinsi.trim() || undefined,
      provinsi: namaDpd.trim() || undefined,
      label: namaDpd ? `DPD ${namaDpd}` : undefined,
    };
  }

  if (value.startsWith("dpc:")) {
    const raw = value.slice(4);
    const [kodeKabupaten = "", namaDpc = "", kodeProvinsi = "", namaDpd = ""] =
      raw.split("|");
    return {
      kodeKabupaten: kodeKabupaten.trim() || undefined,
      dpc: namaDpc.trim() || undefined,
      kodeProvinsi: kodeProvinsi.trim() || undefined,
      provinsi: namaDpd.trim() || undefined,
      label: namaDpc || undefined,
    };
  }

  return {};
}

/**
 * Menyediakan opsi dropdown "Semua Wilayah" dari Master Wilayah Organisasi resmi
 * (`Dpd` 38 provinsi + `DpdDpc` 146 kab/kota) — bukan hanya tabel `Cabang` CMS —
 * sehingga seluruh DPC terdaftar (termasuk Kota Jakarta Selatan, Sleman, dll.) dapat difilter.
 */
export function useWilayahFilterOptions(params: {
  user: UserPayload | null | undefined;
  enabled: boolean;
}) {
  const { user, enabled } = params;
  const superAdmin = isSuperAdmin(user);
  const canFilterWilayah = Boolean(user && user.tingkat !== "DPC");
  const shouldFetch = enabled && canFilterWilayah;

  const { data: dpdRes, isLoading: loadingDpd } = useDpdList({
    pageSize: 100,
    enabled: shouldFetch && superAdmin,
  });

  const { data: dpcList = [], isLoading: loadingDpc } = useRegisteredDpcList();

  const userTingkat = user?.tingkat ?? null;
  const userCabang = user?.cabang ?? null;
  const dpdListData = dpdRes?.data;

  const options = useMemo(() => {
    const items: Array<{
      value: string;
      label: string;
      subLabel?: string;
      searchKey?: string;
    }> = [{ value: "ALL", label: "Semua Wilayah" }];

    // 1. Opsi tingkat DPD (Provinsi) untuk Superadmin DPP
    if (superAdmin) {
      const dpdList = dpdListData ?? [];
      const sortedDpd = [...dpdList]
        .filter((d) => Boolean(d.dpd?.trim()))
        .sort((a, b) => (a.dpd || "").localeCompare(b.dpd || "", "id"));

      for (const dpd of sortedDpd) {
        const nama = (dpd.dpd || "").trim();
        const kode = (dpd.kodeProvinsi || "").trim();
        items.push({
          value: `dpd:${kode}|${nama}`,
          label: `DPD ${nama}`,
          subLabel: "Tingkat Provinsi (DPD)",
          searchKey: `dpd provinsi ${nama} ${kode}`,
        });
      }
    }

    // 2. Opsi tingkat DPC (Kab/Kota) — disaring otomatis untuk Admin DPD
    let scopedDpcs = [...dpcList].filter((d) => Boolean(d.dpc?.trim()));
    if (!superAdmin && userTingkat === "DPD") {
      const userCabangKey = (userCabang || "")
        .toLowerCase()
        .replace(/^dpd\s+(piki\s+)?/i, "")
        .trim();
      if (userCabangKey) {
        const matched = scopedDpcs.filter((d) =>
          (d.dpd || "").toLowerCase().includes(userCabangKey),
        );
        if (matched.length > 0) scopedDpcs = matched;
      }
    }

    scopedDpcs.sort(
      (a, b) =>
        (a.dpc || "").localeCompare(b.dpc || "", "id") ||
        (a.dpd || "").localeCompare(b.dpd || "", "id"),
    );

    for (const dpc of scopedDpcs) {
      const namaDpc = (dpc.dpc || "").trim();
      const namaDpd = (dpc.dpd || "").trim();
      const kodeKab = (dpc.kode_kabupaten || "").trim();
      const kodeProv = (dpc.kode_provinsi || "").trim();
      items.push({
        value: `dpc:${kodeKab}|${namaDpc}|${kodeProv}|${namaDpd}`,
        label: namaDpc,
        subLabel: namaDpd ? `DPC · DPD ${namaDpd}` : "Tingkat Cabang (DPC)",
        searchKey: `dpc ${namaDpc} ${namaDpd} ${kodeKab} ${kodeProv}`,
      });
    }

    return items;
  }, [superAdmin, dpdListData, dpcList, userTingkat, userCabang]);

  return {
    options,
    canFilterWilayah,
    isLoading: loadingDpd || loadingDpc,
  };
}

/**
 * Menyediakan data terpisah untuk dua filter berbeda sesuai nomenklatur PIKI:
 * - Wilayah: daftar 38 Provinsi dari data_master_wilayah
 * - Cabang: daftar DPD dan DPC terpisah (untuk filter tab DPD | DPC)
 */
export function useCabangWilayahFilterData(params: {
  user: UserPayload | null | undefined;
  enabled: boolean;
}) {
  const { user, enabled } = params;
  const superAdmin = isSuperAdmin(user);
  const tingkat: "DPP" | "DPD" | "DPC" | null = superAdmin
    ? "DPP"
    : user?.tingkat === "DPD"
      ? "DPD"
      : user?.tingkat === "DPC"
        ? "DPC"
        : null;

  const canFilterCabang = Boolean(user && tingkat !== "DPC");
  const canFilterWilayah = Boolean(user);

  const { data: masterProvinsi = [], isLoading: loadingProvinsi } =
    useMasterProvinsi();

  const { data: dpdRes, isLoading: loadingDpd } = useDpdList({
    pageSize: 100,
    enabled: enabled && canFilterCabang && superAdmin,
  });

  const { data: dpcList = [], isLoading: loadingDpc } = useRegisteredDpcList();

  const wilayahOptions = useMemo<WilayahProvinsiOption[]>(() => {
    return [...masterProvinsi]
      .filter((p) => Boolean(p.kode_provinsi && p.nama_provinsi))
      .map((p) => ({
        kodeProvinsi: p.kode_provinsi.replace(/\./g, "").trim(),
        nama: p.nama_provinsi.trim(),
      }))
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [masterProvinsi]);

  const dpdListData = dpdRes?.data;
  const dpdOptions = useMemo<CabangDpdOption[]>(() => {
    if (!superAdmin) return [];
    return [...(dpdListData ?? [])]
      .filter((d) => Boolean(d.kodeProvinsi?.trim() && d.dpd?.trim()))
      .map((d) => ({
        kodeProvinsi: d.kodeProvinsi.replace(/\./g, "").trim(),
        nama: d.dpd.trim(),
      }))
      .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [superAdmin, dpdListData]);

  const userTingkat = user?.tingkat ?? null;
  const userCabang = user?.cabang ?? null;

  const dpcOptions = useMemo<CabangDpcOption[]>(() => {
    let scoped = [...dpcList].filter((d) =>
      Boolean(d.kode_kabupaten?.trim() && d.dpc?.trim()),
    );

    if (!superAdmin && userTingkat === "DPD") {
      const userCabangKey = (userCabang || "")
        .toLowerCase()
        .replace(/^dpd\s+(piki\s+)?/i, "")
        .trim();
      if (userCabangKey) {
        const matched = scoped.filter((d) =>
          (d.dpd || "").toLowerCase().includes(userCabangKey),
        );
        if (matched.length > 0) scoped = matched;
      }
    }

    const seen = new Set<string>();
    const result: CabangDpcOption[] = [];
    for (const d of scoped) {
      const kodeKab = (d.kode_kabupaten || "").replace(/\./g, "").trim();
      if (!kodeKab || seen.has(kodeKab)) continue;
      seen.add(kodeKab);
      result.push({
        kodeKabupaten: kodeKab,
        kodeProvinsi: (d.kode_provinsi || "").replace(/\./g, "").trim() || undefined,
        nama: d.dpc.trim(),
        namaDpd: d.dpd?.trim() || undefined,
      });
    }

    return result.sort(
      (a, b) =>
        a.nama.localeCompare(b.nama, "id") ||
        (a.namaDpd || "").localeCompare(b.namaDpd || "", "id"),
    );
  }, [dpcList, superAdmin, userTingkat, userCabang]);

  return {
    tingkat,
    canFilterCabang,
    canFilterWilayah,
    wilayahOptions,
    dpdOptions,
    dpcOptions,
    isLoading: loadingProvinsi || loadingDpd || loadingDpc,
  };
}
