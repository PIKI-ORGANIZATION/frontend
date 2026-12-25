"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SkeletonPageHeader, SkeletonTableRows } from "@/components/ui/skeleton-presets";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import {
  DashboardPageHeader,
  DashboardPageShell,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { hasAnyPermission } from "@/lib/rbac";
import { RoleAccessTab } from "./components/RoleAccessTab";

export default function RoleHakAksesPage() {
  const { user, isReady } = useCurrentUser();
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const canAccessPage = hasAnyPermission(user, [
    "ROLE_READ",
    "ROLE_CREATE",
    "ROLE_UPDATE",
    "MANAGE_ALL_CABANG",
  ]);
  const canCreate = hasAnyPermission(user, [
    "ROLE_CREATE",
    "MANAGE_ALL_CABANG",
  ]);
  const canUpdate = hasAnyPermission(user, [
    "ROLE_UPDATE",
    "MANAGE_ALL_CABANG",
  ]);
  const canDelete = hasAnyPermission(user, [
    "ROLE_DELETE",
    "MANAGE_ALL_CABANG",
  ]);

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader />
        <div className="rounded-2xl border border-black/[0.04] bg-card p-5 dark:border-transparent">
          <table className="w-full">
            <tbody>
              <SkeletonTableRows rows={6} columns={5} />
            </tbody>
          </table>
        </div>
      </DashboardPageShell>
    );
  }

  if (!canAccessPage) {
    return (
      <AccessDeniedState
        title="Akses Role & Hak Akses Terbatas"
        description="Pengelolaan peran pengguna dan matriks izin sistem hanya tersedia untuk Administrator Pusat (DPP) dengan izin ROLE_READ atau MANAGE_ALL_CABANG."
      />
    );
  }

  return (
    <DashboardPageShell>
      <DashboardPageHeader
        title="Role & Hak Akses"
        description="Atur peran pengguna dan matriks izin akses untuk setiap modul dashboard PIKI secara terpusat."
        actions={
          canCreate ? (
            <Button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className={dashboardPrimaryButtonClass}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah Role</span>
            </Button>
          ) : undefined
        }
      />

      <RoleAccessTab
        canCreate={canCreate}
        canUpdate={canUpdate}
        canDelete={canDelete}
        createModalOpen={createModalOpen}
        onCreateModalOpenChange={setCreateModalOpen}
      />
    </DashboardPageShell>
  );
}
