"use client";

import { NewsForm } from "../components/NewsForm";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { DashboardPageShell } from "@/components/dashboard/ui/dashboard-primitives";
import {
  SkeletonFormWithPreview,
  SkeletonPageHeader,
} from "@/components/ui/skeleton-presets";
import { useNewsScope } from "@/hooks/api/useNews";
import { tingkatLabel } from "@/lib/news";

export default function BeritaBaruPage() {
  const scope = useNewsScope();

  if (!scope) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Menyiapkan editor berita baru…" />
      </DashboardPageShell>
    );
  }

  if (!scope.canCreate) {
    return (
      <AccessDeniedState
        title="Akses Pembuatan Berita Ditolak"
        description="Akun Anda tidak memiliki izin untuk membuat berita baru."
        scopeLabel={`Cakupan: ${tingkatLabel(scope.tingkat)}`}
        backHref="/dashboard/berita"
        backLabel="Kembali ke Daftar Berita"
      />
    );
  }

  if (!scope.hasCabangBinding) {
    return (
      <AccessDeniedState
        title="Akun Belum Terhubung ke Cabang"
        description="Akun admin DPD/DPC Anda belum terhubung ke profil cabang mana pun sehingga belum dapat menerbitkan berita. Hubungi Administrator DPP."
        scopeLabel={`Cakupan: ${tingkatLabel(scope.tingkat)}`}
        backHref="/dashboard/berita"
        backLabel="Kembali ke Daftar Berita"
      />
    );
  }

  return <NewsForm mode="create" />;
}
