import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, setSessionCookies } from "@/lib/api";

// Type untuk respon GET /auth/me
export interface ProfileResponse {
  uuid: string;
  email: string;
  username: string;
  statusAkun: string;
  noKta?: string | null;
  namaLengkap?: string;
  namaPanggil?: string;
  profileImg?: string;
  tempatLahir?: string;
  tanggalLahir?: string | null;
  alamat?: string;
  alamatKtp?: string | null;
  jenisPengajuan?: "ANGGOTA" | "PENGURUS";
  tingkatKeanggotaan?: "DPP" | "DPD" | "DPC";
  kodeProvinsiKtp?: string | null;
  provinsiKtp?: string | null;
  kodeKabupatenKtp?: string | null;
  kabupatenKotaKtp?: string | null;
  pendidikanUuid?: string | null;
  pendidikanNama?: string | null;
  pekerjaanUuid?: string | null;
  pekerjaanNama?: string | null;
  bidangProfesiNama?: string | null;
  noWa?: string;
  bidangStudiUuid?: string;
  bidangMinatUuid?: string;
  provinsi?: string;
  kotaDomisili?: string;
  bio?: string;
  pesanKesan?: string;
  angkatan?: string;
  instagram?: string;
  facebook?: string;
  cabang?: {
    uuid: string;
    namaCabang: string;
  };
  dpd?: string;
  dpc?: string;
  anggotaUuid?: string | null; // UUID Anggota untuk QR Code
}

// 1. Fetch Data Profil (GET /auth/me)
export const useGetProfile = () => {
  return useQuery<ProfileResponse, Error>({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await apiFetch<{ message: string; data: ProfileResponse }>(
        "/auth/me",
      );
      return res.data;
    },
  });
};

// 2. Update Data Profil (POST /auth/profile)
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation<
    { message: string; data?: ProfileResponse },
    Error,
    Partial<ProfileResponse>
  >({
    mutationFn: async (payload) => {
      return apiFetch<{ message: string; data?: ProfileResponse }>(
        "/auth/profile",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
};

// 3. Ubah Password (POST /auth/change-password)
export const useChangePassword = () => {
  return useMutation<
    { message: string; accessToken?: string; expiresAt?: string },
    Error,
    { oldPassword: string; newPassword: string }
  >({
    mutationFn: async (payload) => {
      const res = await apiFetch<{
        message: string;
        accessToken?: string;
        expiresAt?: string;
      }>("/auth/change-password", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      // Simpan accessToken baru setelah sesi perangkat lain dicabut oleh server
      if (res.accessToken) {
        setSessionCookies(res.accessToken);
      }
      return res;
    },
  });
};
