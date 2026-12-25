"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DashboardPageHeader,
  DashboardPageShell,
} from "@/components/dashboard/ui/dashboard-primitives";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { SkeletonTablePage } from "@/components/ui/skeleton-presets";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canAccessDashboardPath } from "@/lib/rbac";
import { ImportPreviewData } from "@/hooks/api/useMemberImport";
import { ImportUploadStep } from "./ImportUploadStep";
import { ImportPreviewStep } from "./ImportPreviewStep";
import { ImportResultStep } from "./ImportResultStep";
import { ImportHistoryTable } from "./ImportHistoryTable";
import { cn } from "@/lib/utils";

type ActiveTab = "import" | "history";

export function ImportAnggotaView() {
  const { user, isReady } = useCurrentUser();
  const canAccess = canAccessDashboardPath("/dashboard/anggota/import", user);

  const [activeTab, setActiveTab] = useState<ActiveTab>("import");
  const [previewData, setPreviewData] = useState<ImportPreviewData | null>(
    null,
  );
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);

  const currentStep = activeBatchId ? 3 : previewData ? 2 : 1;

  if (!isReady) {
    return (
      <SkeletonTablePage
        showAction={false}
        columns={5}
        rows={4}
        className="mx-auto w-full max-w-[1440px] py-4 sm:py-5 lg:py-6"
        label="Memuat halaman import massal…"
      />
    );
  }

  if (!canAccess) {
    return (
      <AccessDeniedState
        title="Akses Import Massal Ditolak"
        description="Fitur import massal anggota hanya tersedia untuk Super Admin (DPP)."
      />
    );
  }

  return (
    <DashboardPageShell>
      <DashboardPageHeader
        title="Import Data Anggota"
        description="Unggah berkas Excel (.xlsx) atau CSV (.csv) untuk membuat data registrasi, anggota, dan akun secara massal dengan validasi pratinjau."
        actions={
          <Button
            type="button"
            variant="ghost"
            nativeButton={false}
            render={
              <Link
                href="/dashboard/anggota"
                className="inline-flex items-center gap-2"
              />
            }
            className="h-10 rounded-full bg-card px-4 text-[13.5px] font-medium text-foreground hover:bg-muted border border-black/[0.04] dark:border-transparent cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Daftar Anggota</span>
          </Button>
        }
      />

      {/* Pill Tab Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit items-center gap-1 rounded-full bg-card p-1 border border-black/[0.04] dark:border-transparent">
          {[
            { id: "import" as const, label: "Import Data Baru" },
            { id: "history" as const, label: "Riwayat Batch Import" },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-[13.5px] font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Clean Step Indicator saat di tab Import */}
        {activeTab === "import" && (
          <ol className="flex items-center gap-2 text-xs">
            {[
              { step: 1, label: "1. Template & Unggah" },
              { step: 2, label: "2. Pratinjau & Validasi" },
              { step: 3, label: "3. Eksekusi & Hasil" },
            ].map((item, idx) => {
              const isActive = currentStep === item.step;
              const isDone = currentStep > item.step;
              return (
                <React.Fragment key={item.step}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-border">
                      /
                    </span>
                  )}
                  <li
                    className={cn(
                      "rounded-full px-2.5 py-1 font-medium transition-colors",
                      isActive && "bg-primary/12 text-primary",
                      isDone && "text-emerald-600 dark:text-emerald-400",
                      !isActive && !isDone && "text-muted-foreground",
                    )}
                  >
                    {item.label}
                  </li>
                </React.Fragment>
              );
            })}
          </ol>
        )}
      </div>

      {/* Main Content */}
      {activeTab === "history" ? (
        <ImportHistoryTable />
      ) : activeBatchId ? (
        <ImportResultStep
          batchId={activeBatchId}
          onReset={() => {
            setActiveBatchId(null);
            setPreviewData(null);
          }}
        />
      ) : previewData ? (
        <ImportPreviewStep
          preview={previewData}
          onBack={() => setPreviewData(null)}
          onStarted={(batchId) => setActiveBatchId(batchId)}
        />
      ) : (
        <ImportUploadStep onValidated={(data) => setPreviewData(data)} />
      )}
    </DashboardPageShell>
  );
}
