"use client";

import { useMemo } from "react";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { DashboardPageShell } from "@/components/dashboard/ui/dashboard-primitives";
import {
  SkeletonFormWithPreview,
  SkeletonPageHeader,
} from "@/components/ui/skeleton-presets";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { resolveProgramKerjaCmsAccess } from "@/lib/rbac";
import { ProgramKerjaForm } from "../components/ProgramKerjaForm";

export default function ProgramKerjaBaruPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveProgramKerjaCmsAccess(user), [user]);

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Menyiapkan editor program kerja…" />
      </DashboardPageShell>
    );
  }

  if (!access.canManage) {
    return (
      <AccessDeniedState
        title="Akses Pembuatan Program Ditolak"
        description="Akun Anda tidak memiliki izin PROGRAM_MANAGE untuk membuat program kerja baru."
        backHref="/dashboard/program-kerja"
        backLabel="Kembali ke Program Kerja"
      />
    );
  }

  if (access.isUnlinkedBranchAdmin) {
    return (
      <AccessDeniedState
        title="Akun Belum Terhubung ke Cabang"
        description="Akun admin DPD/DPC Anda belum terhubung ke profil cabang mana pun sehingga belum dapat membuat program kerja. Hubungi Administrator DPP."
        backHref="/dashboard/program-kerja"
        backLabel="Kembali ke Program Kerja"
      />
    );
  }

  return <ProgramKerjaForm mode="create" />;
}
