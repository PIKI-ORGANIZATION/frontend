"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Building2, Building, Landmark, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { SkeletonTablePage } from "@/components/ui/skeleton-presets";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardTabCount,
  DashboardTabsList,
  DashboardTabsTrigger,
} from "@/components/dashboard/ui/dashboard-primitives";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { resolveWilayahAccess, WilayahScope } from "@/lib/rbac";
import {
  useMasterProvinsi,
  useCabangList,
  useCabangById,
  useUpdateCabang,
  useDpdList,
  useAllDpcList,
} from "@/features/wilayah/hooks/useWilayah";
import { CabangFormValues } from "@/features/wilayah/types";
import { DpdTab } from "./components/DpdTab";
import { DpcTab } from "./components/DpcTab";
import { CabangEditorDialog } from "./components/CabangEditorDialog";

type WilayahTabType = "dpd" | "dpc";

const SCOPE_META: Record<
  Exclude<WilayahScope, "UNLINKED">,
  { label: string; description: string }
> = {
  DPP: {
    label: "Cakupan Nasional (DPP)",
    description:
      "Kelola struktur wilayah DPD (Provinsi), DPC (Kabupaten/Kota), serta profil visi, misi, dan kontak masing-masing wilayah",
  },
  DPD: {
    label: "Cakupan Provinsi (DPD)",
    description:
      "Kelola informasi kepengurusan dan profil DPD provinsi Anda serta pantau daftar DPC di wilayah provinsi Anda",
  },
  DPC: {
    label: "Cakupan Kabupaten/Kota (DPC)",
    description:
      "Lihat dan perbarui informasi kepengurusan, profil, kontak, serta nomor SK untuk DPC di wilayah kabupaten/kota Anda",
  },
};

export default function WilayahDanCabangPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveWilayahAccess(user), [user]);

  const [selectedTab, setSelectedTab] = useState<WilayahTabType | null>(null);
  const [editingCabangUuid, setEditingCabangUuid] = useState<string | null>(
    null,
  );

  const shouldFetchMasterProvinsi =
    isReady &&
    (access.canCreateDpd || access.canCreateDpc || access.canFilterProvinsi);

  const { data: masterProvinsi = [] } = useMasterProvinsi(
    shouldFetchMasterProvinsi,
  );
  const { data: rawCabangList = [] } = useCabangList({
    mode: "dropdown",
    pageSize: 500,
    enabled: isReady && access.canViewCabang,
  });
  const { data: editingCabangDetail, isError: isEditCabangError } =
    useCabangById(editingCabangUuid, Boolean(editingCabangUuid));

  useEffect(() => {
    if (isEditCabangError && editingCabangUuid) {
      toast.error("Gagal memuat detail profil wilayah. Silakan coba lagi.");
    }
  }, [isEditCabangError, editingCabangUuid]);

  const activeEditingCabangUuid = isEditCabangError ? null : editingCabangUuid;
  const updateCabangMutation = useUpdateCabang();
  const { data: dpdResponse } = useDpdList({
    pageSize: 100,
    enabled: isReady && access.canViewDpd,
  });
  const { data: dpcResponse } = useAllDpcList(isReady && access.canViewDpc);

  const cabangList = useMemo(
    () => (Array.isArray(rawCabangList) ? rawCabangList : []),
    [rawCabangList],
  );
  const dppPusatCabang = useMemo(
    () =>
      cabangList.find(
        (c) =>
          c.isCabang === false &&
          c.namaCabang.toLowerCase().includes("dpp"),
      ) ?? cabangList.find((c) => c.isCabang === false),
    [cabangList],
  );
  const dpdList = useMemo(
    () => (Array.isArray(dpdResponse?.data) ? dpdResponse.data : []),
    [dpdResponse],
  );
  const dpcList = useMemo(
    () => (Array.isArray(dpcResponse?.data) ? dpcResponse.data : []),
    [dpcResponse],
  );

  const dpdTotal = dpdResponse?.meta?.total ?? dpdList.length;
  const dpcTotal = dpcResponse?.meta?.total ?? dpcList.length;

  const availableTabs = useMemo(() => {
    const tabs: Array<{
      id: WilayahTabType;
      label: string;
      count: number;
      icon: React.ElementType;
    }> = [];

    if (access.canViewDpd) {
      tabs.push({
        id: "dpd",
        label: "Tingkat Daerah (DPD)",
        count: dpdTotal,
        icon: Building2,
      });
    }

    if (access.canViewDpc) {
      tabs.push({
        id: "dpc",
        label: "Tingkat Cabang (DPC)",
        count: dpcTotal,
        icon: Building,
      });
    }

    return tabs;
  }, [access.canViewDpd, access.canViewDpc, dpdTotal, dpcTotal]);

  const activeTab: WilayahTabType | null = useMemo(() => {
    if (selectedTab && availableTabs.some((t) => t.id === selectedTab)) {
      return selectedTab;
    }
    return availableTabs[0]?.id ?? null;
  }, [selectedTab, availableTabs]);

  // 0. Hydration Loading State
  if (!isReady) {
    return (
      <SkeletonTablePage
        showTabs
        tabCount={2}
        columns={5}
        rows={6}
        className="mx-auto w-full max-w-[1440px] py-4 sm:py-5 lg:py-6"
        label="Memuat cakupan wilayah akun…"
      />
    );
  }

  // 0b. Unlinked Admin State
  if (access.scope === "UNLINKED") {
    return (
      <DashboardPageShell>
        <DashboardPageHeader title="Manajemen Wilayah & Cabang" />
        <div className="rounded-2xl border border-amber-500/25 bg-card p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">
                Akun Belum Ditautkan ke Wilayah DPD / DPC
              </h2>
              <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                Akun admin Anda saat ini belum memiliki tautan ke profil Cabang
                yang terhubung dengan DPD atau DPC. Silakan hubungi{" "}
                <span className="font-medium text-foreground">
                  Super Admin (DPP)
                </span>{" "}
                untuk menautkan akun Anda ke wilayah terkait, kemudian lakukan{" "}
                <span className="font-medium text-foreground">login ulang</span>{" "}
                agar hak akses wilayah aktif.
              </p>
            </div>
          </div>
        </div>
      </DashboardPageShell>
    );
  }

  const scopeMeta = SCOPE_META[access.scope];

  return (
    <DashboardPageShell>
      {/* 1. Page Header */}
      <DashboardPageHeader
        title="Manajemen Wilayah & Cabang"
        description={
          <>
            {scopeMeta.description}
            <span className="mx-2 text-border" aria-hidden="true">
              •
            </span>
            <span className="font-medium text-foreground/80">
              {scopeMeta.label}
            </span>
          </>
        }
        actions={
          access.scope === "DPP" && dppPusatCabang ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditingCabangUuid(dppPusatCabang.uuid)}
              className="h-10 gap-2 rounded-full bg-card px-4 text-[13.5px] font-medium text-foreground hover:bg-muted border border-black/[0.04] dark:border-transparent cursor-pointer"
            >
              <Landmark className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Edit Profil DPP Pusat</span>
            </Button>
          ) : undefined
        }
      />

      {/* 2. Floating Pill Tab Bar */}
      {availableTabs.length > 1 && activeTab && (
        <Tabs
          value={activeTab}
          onValueChange={(value) => setSelectedTab(value as WilayahTabType)}
        >
          <div className="flex items-center">
            <DashboardTabsList aria-label="Kategori wilayah dan cabang">
              {availableTabs.map((tab) => (
                <DashboardTabsTrigger key={tab.id} value={tab.id}>
                  <span>{tab.label}</span>
                  <DashboardTabCount>{tab.count}</DashboardTabCount>
                </DashboardTabsTrigger>
              ))}
            </DashboardTabsList>
          </div>
        </Tabs>
      )}

      {/* 3. Tab Contents */}
      <div>
        {activeTab === "dpd" && access.canViewDpd && (
          <DpdTab
            masterProvinsi={masterProvinsi}
            allDpdList={dpdList}
            access={access}
            onEditCabangProfile={(uuid) => setEditingCabangUuid(uuid)}
          />
        )}

        {activeTab === "dpc" && access.canViewDpc && (
          <DpcTab
            masterProvinsi={masterProvinsi}
            allDpcList={dpcList}
            access={access}
            onEditCabangProfile={(uuid) => setEditingCabangUuid(uuid)}
          />
        )}
      </div>

      {/* Direct Profile Editor Sheet (bisa dipanggil dari tab DPD, DPC, maupun tombol DPP Pusat) */}
      {Boolean(activeEditingCabangUuid) && editingCabangDetail && (
        <CabangEditorDialog
          open={Boolean(activeEditingCabangUuid)}
          onOpenChange={(open) => !open && setEditingCabangUuid(null)}
          cabang={editingCabangDetail}
          cabangList={cabangList}
          dpdList={dpdList}
          dpcList={dpcList}
          masterProvinsi={masterProvinsi}
          isSuperAdmin={access.scope === "DPP"}
          onSave={async (payload: CabangFormValues) => {
            if (!activeEditingCabangUuid) return;
            await updateCabangMutation.mutateAsync({
              uuid: activeEditingCabangUuid,
              payload,
            });
            setEditingCabangUuid(null);
          }}
          isSubmitting={updateCabangMutation.isPending}
        />
      )}
    </DashboardPageShell>
  );
}
