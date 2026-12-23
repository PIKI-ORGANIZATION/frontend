"use client";

import { useMemo } from "react";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { DashboardPageShell } from "@/components/dashboard/ui/dashboard-primitives";
import {
  SkeletonFormWithPreview,
  SkeletonPageHeader,
} from "@/components/ui/skeleton-presets";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { resolveBidangProfesiCmsAccess } from "@/lib/rbac";
import { BidangProfesiForm } from "../components/BidangProfesiForm";

export default function BidangProfesiBaruPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveBidangProfesiCmsAccess(user), [user]);

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <SkeletonFormWithPreview label="Menyiapkan formulir bidang profesi…" />
      </DashboardPageShell>
    );
  }

  if (!access.canManage) {
    return (
      <AccessDeniedState
        title="Akses Pembuatan Bidang Profesi Ditolak"
        description="Akun Anda tidak memiliki izin BIDANG_PROFESI_MANAGE untuk menambahkan bidang profesi baru."
        backHref="/dashboard/bidang-profesi"
        backLabel="Kembali ke CMS Bidang Profesi"
      />
    );
  }

  return <BidangProfesiForm mode="create" />;
}
