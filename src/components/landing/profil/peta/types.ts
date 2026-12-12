import type { Feature, FeatureCollection, Geometry } from "geojson";

export interface GeoRegionProperties {
  code: string;
  name: string;
  provinceCode?: string;
  provinceName?: string;
}

export type GeoRegionFeature = Feature<Geometry, GeoRegionProperties>;
export type GeoRegionCollection = FeatureCollection<Geometry, GeoRegionProperties>;

export interface DpcWilayahStat {
  kodeKabupaten: string;
  kodeProvinsi: string;
  namaDpc: string;
  jumlahAnggota: number;
  statusAktif: boolean;
}

export interface DpdWilayahStat {
  kodeProvinsi: string;
  namaProvinsi: string;
  namaDpd: string;
  jumlahAnggota: number;
  jumlahDpcAktif: number;
  totalKabupaten: number;
  dpcList: DpcWilayahStat[];
}

export interface NationalStatsSummary {
  totalAnggota: number;
  totalDpdAktif: number;
  totalProvinsi: number;
  totalDpcAktif: number;
}

export interface WilayahStatsDataset {
  summary: NationalStatsSummary;
  dpdList: DpdWilayahStat[];
  dpdByCode: Record<string, DpdWilayahStat>;
  dpcByCode: Record<string, DpcWilayahStat>;
}
