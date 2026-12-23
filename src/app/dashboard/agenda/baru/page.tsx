"use client";

import { useMemo } from "react";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { DashboardPageShell } from "@/components/dashboard/ui/dashboard-primitives";
import {
  SkeletonFormWithPreview,
  SkeletonPageHeader,
} from "@/components/ui/skeleton-presets";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { resolveAgendaCmsAccess } from "@/lib/rbac";
import { AgendaForm } from "../components/AgendaForm";

export default function AgendaBaruPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveAgendaCmsAccess(user), [user]);

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Menyiapkan editor agenda kegiatan…" />
      </DashboardPageShell>
    );
  }

  if (!access.canManage) {
    return (
      <AccessDeniedState
        title="Akses Pembuatan Agenda Ditolak"
        description="Akun Anda tidak memiliki izin AGENDA_MANAGE untuk membuat agenda kegiatan baru."
        backHref="/dashboard/agenda"
        backLabel="Kembali ke CMS Agenda"
      />
    );
  }

  if (access.isUnlinkedBranchAdmin) {
    return (
      <AccessDeniedState
        title="Akun Belum Terhubung ke Cabang"
        description="Akun admin DPD/DPC Anda belum terhubung ke profil cabang mana pun sehingga belum dapat membuat agenda. Hubungi Administrator DPP."
        backHref="/dashboard/agenda"
        backLabel="Kembali ke CMS Agenda"
      />
    );
  }

  return <AgendaForm mode="create" />;
}
