"use client";

import { use, useMemo } from "react";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { DashboardPageShell } from "@/components/dashboard/ui/dashboard-primitives";
import {
  SkeletonFormWithPreview,
  SkeletonPageHeader,
} from "@/components/ui/skeleton-presets";
import { useBidangProfesiById } from "@/hooks/api/useBidangProfesi";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { extractCmsErrorMessage } from "@/lib/cms";
import { resolveBidangProfesiCmsAccess } from "@/lib/rbac";
import { BidangProfesiForm } from "../../components/BidangProfesiForm";

export default function EditBidangProfesiPage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = use(params);
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveBidangProfesiCmsAccess(user), [user]);

  const query = useBidangProfesiById(uuid, {
    enabled: Boolean(isReady && access.canManage),
  });

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Memeriksa hak akses bidang profesi…" />
      </DashboardPageShell>
    );
  }

  if (!access.canManage) {
    return (
      <AccessDeniedState
        title="Akses Penyuntingan Bidang Profesi Ditolak"
        description="Akun Anda tidak memiliki izin BIDANG_PROFESI_MANAGE untuk menyunting bidang profesi."
        backHref="/dashboard/bidang-profesi"
        backLabel="Kembali ke CMS Bidang Profesi"
      />
    );
  }

  if (query.isLoading) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Memuat detail bidang profesi…" />
      </DashboardPageShell>
    );
  }

  if (query.isError || !query.data) {
    return (
      <AccessDeniedState
        title="Bidang Profesi Tidak Ditemukan"
        description={extractCmsErrorMessage(
          query.error,
          "Data bidang profesi tidak ditemukan atau sudah dihapus.",
        )}
        backHref="/dashboard/bidang-profesi"
        backLabel="Kembali ke CMS Bidang Profesi"
      />
    );
  }

  return <BidangProfesiForm mode="edit" initial={query.data} />;
}
