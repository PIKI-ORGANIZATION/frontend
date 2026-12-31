import { useQuery } from "@tanstack/react-query";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

export interface PublicAnggotaProfile {
  uuid: string;
  namaLengkap: string;
  noKta: string | null; // Nomor Anggota
  profileImg: string | null; // Foto profil
  noWa: string | null;
  provinsi: string | null;
  kotaDomisili: string | null;
  jenisPengajuan?: "ANGGOTA" | "PENGURUS";
  tingkatKeanggotaan?: "DPP" | "DPD" | "DPC";
  provinsiKtp?: string | null;
  kabupatenKotaKtp?: string | null;
  statusKeanggotaan: string; // "AKTIF" | "MEMBER" | "NON_MEMBER" | dll
  statusKta: string | null; // "ACTIVE" | "INACTIVE"
  tglAktivasiKta: string | null; // Tanggal aktivasi (berlaku sejak)
  approvedAtDPP?: string | null;
  approvedAtDPC?: string | null;
  email: string | null;
  insert_at: string; // Bergabung sejak
  cabang: {
    uuid: string;
    namaCabang: string;
    provinsi: string;
  } | null;
  pendidikanRef: { uuid?: string; nama: string } | null;
  pekerjaanRef: {
    uuid?: string;
    nama: string;
    bidangProfesi?: { uuid: string; nama: string } | null;
  } | null;
  bidangStudiRef: { uuid?: string; nama: string } | null;
  bidangMinatRef: { uuid?: string; nama: string } | null;
  registrasi: {
    id: string;
    statusVerifikasi: string;
    statusPembayaran?: string;
    langkahSekarang?: number;
    jenisPengajuan?: "ANGGOTA" | "PENGURUS";
    tingkatKeanggotaan?: "DPP" | "DPD" | "DPC";
    dpd: string | null;
    dpc: string | null;
    tglVerifikasi?: string | null;
    tglPersetujuanPdp: string | null;
  } | null;
}

export function usePublicAnggota(uuid: string) {
  return useQuery<{ success: boolean; data: PublicAnggotaProfile }>({
    queryKey: ["public-anggota", uuid],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/anggotas/public/profile/${uuid}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Profil tidak ditemukan");
      }
      return res.json();
    },
    enabled: Boolean(uuid),
    staleTime: 1000 * 60 * 5, // 5 menit
    retry: 1,
  });
}
