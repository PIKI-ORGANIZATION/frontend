import { useQuery } from "@tanstack/react-query";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

export interface MasterProvinsiItem {
  kode_provinsi: string;
  nama_provinsi: string;
}

export interface MasterKabupatenItem {
  kode_provinsi: string;
  nama_provinsi: string;
  kode_kabupaten: string;
  nama_kabupaten: string;
}

export interface MasterKecamatanItem {
  kode_kabupaten: string;
  kode_kecamatan: string;
  nama_kecamatan: string;
}

export interface MasterKelurahanItem {
  kode_kecamatan: string;
  kode_kel_desa: string;
  nama_kel_desa: string;
}

export interface RegisteredDpcItem {
  id: number | string;
  dpd: string;
  dpc: string;
  kode_provinsi: string | null;
  kode_kabupaten: string | null;
  pengurus?: string | null;
  no_handphone?: string | null;
  keterangan?: string | null;
  penerbitan_sk?: string | null;
}

export function useDpp() {
  return useQuery({
    queryKey: ["dpp"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/master-wilayah/dpd`);
      if (!res.ok) throw new Error("Gagal mengambil data Provinsi (DPD)");
      const json = await res.json();
      if (json.data) {
        // Map dpd back to dpp for frontend state compatibility
        json.data = json.data.map(
          (item: { dpd: string; [key: string]: unknown }) => ({
            ...item,
            dpp: item.dpd,
          }),
        );
      }
      return json;
    },
  });
}

export function useDpc(
  dppName: string | undefined,
  kodeProvinsi?: string | undefined,
) {
  return useQuery({
    queryKey: ["dpc", dppName, kodeProvinsi],
    queryFn: async () => {
      const q = new URLSearchParams();
      if (dppName) q.set("dpd", dppName);
      if (kodeProvinsi) q.set("kode_provinsi", kodeProvinsi);

      const res = await fetch(
        `${API_BASE}/master-wilayah/dpc?${q.toString()}`,
      );
      if (!res.ok) throw new Error("Gagal mengambil data Kabupaten/Kota (DPC)");
      return res.json();
    },
    enabled: !!(dppName || kodeProvinsi),
  });
}

/**
 * Daftar seluruh DPC yang resmi terdaftar di tabel dpd_dpc (lengkap dengan DPD pengampunya).
 */
export function useRegisteredDpcList() {
  return useQuery<RegisteredDpcItem[]>({
    queryKey: ["dpc", "registered-only"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await fetch(
        `${API_BASE}/master-wilayah/dpc?registeredOnly=true`,
      );
      if (!res.ok) {
        throw new Error("Gagal memuat daftar DPC terdaftar");
      }
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    },
  });
}

/**
 * Master Provinsi dari data_master_wilayah (38 provinsi)
 */
export function useMasterProvinsi() {
  return useQuery<MasterProvinsiItem[]>({
    queryKey: ["master-wilayah", "provinsi"],
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/master-wilayah/master-provinsi`);
      if (!res.ok) throw new Error("Gagal memuat daftar provinsi");
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    },
  });
}

/**
 * Master Kabupaten/Kota berdasarkan kode_provinsi
 */
export function useMasterKabupaten(kodeProvinsi?: string) {
  return useQuery<MasterKabupatenItem[]>({
    queryKey: ["master-wilayah", "kabupaten", kodeProvinsi],
    enabled: Boolean(kodeProvinsi),
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const q = new URLSearchParams({ kode_provinsi: kodeProvinsi! });
      const res = await fetch(
        `${API_BASE}/master-wilayah/master-kabupaten?${q.toString()}`,
      );
      if (!res.ok) throw new Error("Gagal memuat daftar kabupaten/kota");
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    },
  });
}

/**
 * Master Kecamatan berdasarkan kode_kabupaten
 */
export function useMasterKecamatan(kodeKabupaten?: string) {
  return useQuery<MasterKecamatanItem[]>({
    queryKey: ["master-wilayah", "kecamatan", kodeKabupaten],
    enabled: Boolean(kodeKabupaten),
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const q = new URLSearchParams({ kode_kabupaten: kodeKabupaten! });
      const res = await fetch(
        `${API_BASE}/master-wilayah/master-kecamatan?${q.toString()}`,
      );
      if (!res.ok) throw new Error("Gagal memuat daftar kecamatan");
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    },
  });
}

/**
 * Master Kelurahan/Desa berdasarkan kode_kecamatan
 */
export function useMasterKelurahan(kodeKecamatan?: string) {
  return useQuery<MasterKelurahanItem[]>({
    queryKey: ["master-wilayah", "kelurahan", kodeKecamatan],
    enabled: Boolean(kodeKecamatan),
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const q = new URLSearchParams({ kode_kecamatan: kodeKecamatan! });
      const res = await fetch(
        `${API_BASE}/master-wilayah/master-kelurahan?${q.toString()}`,
      );
      if (!res.ok) throw new Error("Gagal memuat daftar kelurahan/desa");
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    },
  });
}
