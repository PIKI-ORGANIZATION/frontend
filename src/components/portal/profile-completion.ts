import type { ProfileResponse } from "@/hooks/api/useProfile";

export interface ProfileCompletionInfo {
  percent: number;
  filledCount: number;
  totalCount: number;
  missingLabels: string[];
}

export function getProfileCompletionInfo(
  profile: ProfileResponse | undefined,
): ProfileCompletionInfo {
  if (!profile) {
    return { percent: 0, filledCount: 0, totalCount: 0, missingLabels: [] };
  }

  const checks: Array<{ label: string; value: unknown }> = [
    { label: "Nama Lengkap", value: profile.namaLengkap },
    { label: "Tempat Lahir", value: profile.tempatLahir },
    { label: "Tanggal Lahir", value: profile.tanggalLahir },
    { label: "Nomor WhatsApp", value: profile.noWa },
    { label: "Pendidikan Terakhir", value: profile.pendidikanUuid },
    { label: "Pekerjaan", value: profile.pekerjaanUuid },
    { label: "Provinsi", value: profile.provinsi },
    { label: "Kabupaten / Kota", value: profile.kotaDomisili },
    { label: "Alamat Domisili", value: profile.alamat },
    { label: "Foto Profil", value: profile.profileImg },
  ];

  const missingLabels: string[] = [];
  let filledCount = 0;

  for (const item of checks) {
    const filled =
      item.value !== null &&
      item.value !== undefined &&
      String(item.value).trim() !== "";
    if (filled) filledCount += 1;
    else missingLabels.push(item.label);
  }

  return {
    percent: Math.round((filledCount / checks.length) * 100),
    filledCount,
    totalCount: checks.length,
    missingLabels,
  };
}
