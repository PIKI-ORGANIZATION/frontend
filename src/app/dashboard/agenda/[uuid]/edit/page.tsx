"use client";

import { use, useMemo } from "react";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { DashboardPageShell } from "@/components/dashboard/ui/dashboard-primitives";
import {
  SkeletonFormWithPreview,
  SkeletonPageHeader,
} from "@/components/ui/skeleton-presets";
import { useAgendaById } from "@/hooks/api/useAgenda";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { extractCmsErrorMessage } from "@/lib/cms";
import { canWriteCabangItem, resolveAgendaCmsAccess } from "@/lib/rbac";
import { AgendaForm } from "../../components/AgendaForm";

export default function EditAgendaPage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = use(params);
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveAgendaCmsAccess(user), [user]);

  const canFetch = Boolean(
    isReady && access.canManage && !access.isUnlinkedBranchAdmin,
  );
  const query = useAgendaById(uuid, { enabled: canFetch });

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Memeriksa hak akses agenda kegiatan…" />
      </DashboardPageShell>
    );
  }

  if (!access.canManage) {
    return (
      <AccessDeniedState
        title="Akses Penyuntingan Agenda Ditolak"
        description="Akun Anda tidak memiliki izin AGENDA_MANAGE untuk menyunting agenda kegiatan."
        backHref="/dashboard/agenda"
        backLabel="Kembali ke CMS Agenda"
      />
    );
  }

  if (access.isUnlinkedBranchAdmin) {
    return (
      <AccessDeniedState
        title="Akun Belum Terhubung ke Cabang"
        description="Akun admin DPD/DPC Anda belum terhubung ke profil cabang mana pun sehingga tidak dapat menyunting agenda."
        backHref="/dashboard/agenda"
        backLabel="Kembali ke CMS Agenda"
      />
    );
  }

  if (query.isLoading) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Memuat detail agenda kegiatan…" />
      </DashboardPageShell>
    );
  }

  if (query.isError || !query.data) {
    return (
      <AccessDeniedState
        title="Agenda Tidak Dapat Diakses"
        description={extractCmsErrorMessage(
          query.error,
          "Agenda tidak ditemukan atau berada di luar cakupan wilayah Anda.",
        )}
        backHref="/dashboard/agenda"
        backLabel="Kembali ke CMS Agenda"
      />
    );
  }

  if (!canWriteCabangItem(user, query.data.cabangUuid)) {
    return (
      <AccessDeniedState
        title="Agenda Milik Cabang Lain"
        description={`Anda hanya memiliki izin untuk menyunting agenda milik cabang ${user?.cabang || access.scope}.`}
        backHref="/dashboard/agenda"
        backLabel="Kembali ke CMS Agenda"
      />
    );
  }

  return <AgendaForm mode="edit" initial={query.data} />;
}
