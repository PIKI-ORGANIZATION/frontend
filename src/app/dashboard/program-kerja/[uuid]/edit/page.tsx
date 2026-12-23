"use client";

import { use, useMemo } from "react";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { DashboardPageShell } from "@/components/dashboard/ui/dashboard-primitives";
import {
  SkeletonFormWithPreview,
  SkeletonPageHeader,
} from "@/components/ui/skeleton-presets";
import { useProgramKerjaById } from "@/hooks/api/useProgramKerja";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { extractCmsErrorMessage } from "@/lib/cms";
import {
  canWriteCabangItem,
  resolveProgramKerjaCmsAccess,
} from "@/lib/rbac";
import { ProgramKerjaForm } from "../../components/ProgramKerjaForm";

export default function EditProgramKerjaPage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = use(params);
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveProgramKerjaCmsAccess(user), [user]);

  const canFetch = Boolean(
    isReady && access.canManage && !access.isUnlinkedBranchAdmin,
  );
  const query = useProgramKerjaById(uuid, { enabled: canFetch });

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Memeriksa hak akses program kerja…" />
      </DashboardPageShell>
    );
  }

  if (!access.canManage) {
    return (
      <AccessDeniedState
        title="Akses Penyuntingan Program Ditolak"
        description="Akun Anda tidak memiliki izin PROGRAM_MANAGE untuk menyunting program kerja."
        backHref="/dashboard/program-kerja"
        backLabel="Kembali ke Program Kerja"
      />
    );
  }

  if (access.isUnlinkedBranchAdmin) {
    return (
      <AccessDeniedState
        title="Akun Belum Terhubung ke Cabang"
        description="Akun admin DPD/DPC Anda belum terhubung ke profil cabang mana pun sehingga tidak dapat menyunting program kerja."
        backHref="/dashboard/program-kerja"
        backLabel="Kembali ke Program Kerja"
      />
    );
  }

  if (query.isLoading) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Memuat detail program kerja…" />
      </DashboardPageShell>
    );
  }

  if (query.isError || !query.data) {
    return (
      <AccessDeniedState
        title="Program Kerja Tidak Dapat Diakses"
        description={extractCmsErrorMessage(
          query.error,
          "Program kerja tidak ditemukan atau berada di luar cakupan wilayah Anda.",
        )}
        backHref="/dashboard/program-kerja"
        backLabel="Kembali ke Program Kerja"
      />
    );
  }

  if (!canWriteCabangItem(user, query.data.cabangUuid)) {
    return (
      <AccessDeniedState
        title="Program Kerja Milik Cabang Lain"
        description={`Anda hanya memiliki izin untuk menyunting program kerja milik cabang ${user?.cabang || access.scope}.`}
        backHref="/dashboard/program-kerja"
        backLabel="Kembali ke Program Kerja"
      />
    );
  }

  return <ProgramKerjaForm mode="edit" initial={query.data} />;
}
