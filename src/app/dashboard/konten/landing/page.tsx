"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, History, LayoutTemplate, Compass } from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import {
  SkeletonFormSections,
  SkeletonFormWithPreview,
  SkeletonPageHeader,
  SkeletonTimelineList,
} from "@/components/ui/skeleton-presets";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardTabCount,
  DashboardTabsList,
  DashboardTabsTrigger,
} from "@/components/dashboard/ui/dashboard-primitives";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { resolveLandingCmsAccess } from "@/lib/rbac";
import { useSejarah } from "@/features/sejarah/hooks/useSejarah";
import { useAdminLandingSettings } from "@/features/page-setting/hooks/usePageSettings";
import { LANDING_SETTING_KEYS } from "@/features/page-setting/types";
import { HistoryTab } from "./components/HistoryTab";
import { HeroSectionTab } from "./components/HeroSectionTab";
import { AboutVisionTab } from "./components/AboutVisionTab";

type LandingTabKey = "history" | "hero" | "about";

export default function CmsLandingPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveLandingCmsAccess(user), [user]);
  const [activeTab, setActiveTab] = useState<LandingTabKey>("history");

  const { events: historyEvents } = useSejarah({
    fixed: "all",
    enabled: isReady && access.canView,
  });

  const {
    hero: heroContent,
    aboutVision: aboutVisionContent,
    isLoading: isLoadingSettings,
    upsertSetting,
  } = useAdminLandingSettings(isReady && access.canManagePageSettings);

  const tabs = useMemo(() => {
    const list: Array<{
      id: LandingTabKey;
      label: string;
      icon: React.ElementType;
      count?: number;
    }> = [
      {
        id: "history",
        label: "Linimasa Sejarah",
        icon: History,
        count: historyEvents.length,
      },
    ];

    if (access.canManagePageSettings) {
      list.push(
        {
          id: "hero",
          label: "Hero Section & CTA",
          icon: LayoutTemplate,
        },
        {
          id: "about",
          label: "Tentang & Visi-Misi",
          icon: Compass,
        },
      );
    }

    return list;
  }, [access.canManagePageSettings, historyEvents.length]);

  const currentTab = tabs.some((t) => t.id === activeTab)
    ? activeTab
    : "history";

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader showTabs tabCount={3} />
        <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
          <SkeletonTimelineList rows={4} label="Memuat CMS Landing Page…" />
        </div>
      </DashboardPageShell>
    );
  }

  if (!access.canView) {
    return (
      <AccessDeniedState
        title="Akses CMS Landing Page Ditolak"
        description="Akun Anda tidak memiliki izin SEJARAH_MANAGE atau MANAGE_PAGE_SETTINGS untuk mengakses halaman manajemen konten beranda."
      />
    );
  }

  return (
    <DashboardPageShell>
      {/* 1. Page Header */}
      <DashboardPageHeader
        title="Halaman Beranda"
        description="Kelola teks hero banner, profil pengantar, visi misi, dan linimasa sejarah yang tampil pada beranda publik PIKI."
        actions={
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-card px-4 text-[13.5px] font-medium text-foreground border border-black/[0.04] dark:border-transparent transition-colors hover:bg-card/80 cursor-pointer"
          >
            <span>Buka Halaman Publik</span>
            <ExternalLink
              className="h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
          </Link>
        }
      />

      {/* 2. Floating Pill Tab Bar */}
      <Tabs
        value={currentTab}
        onValueChange={(value) => setActiveTab(value as LandingTabKey)}
      >
        <div className="flex items-center">
          <DashboardTabsList aria-label="Bagian Halaman Beranda">
            {tabs.map((tab) => (
              <DashboardTabsTrigger key={tab.id} value={tab.id}>
                <span>{tab.label}</span>
                {typeof tab.count === "number" ? (
                  <DashboardTabCount>{tab.count}</DashboardTabCount>
                ) : null}
              </DashboardTabsTrigger>
            ))}
          </DashboardTabsList>
        </div>
      </Tabs>

      {/* 3. Active Tab Content */}
      {currentTab === "history" && (
        <HistoryTab
          canManage={access.canManageSejarah}
          enabled={isReady && access.canView}
        />
      )}

      {currentTab === "hero" && access.canManagePageSettings && (
        <>
          {isLoadingSettings ? (
            <SkeletonFormWithPreview label="Memuat pengaturan Hero Section…" />
          ) : (
            <HeroSectionTab
              hero={heroContent}
              isSaving={upsertSetting.isPending}
              onSave={async (updated) => {
                await upsertSetting.mutateAsync({
                  key: LANDING_SETTING_KEYS.HERO,
                  valueObj: updated,
                });
              }}
            />
          )}
        </>
      )}

      {currentTab === "about" && access.canManagePageSettings && (
        <>
          {isLoadingSettings ? (
            <SkeletonFormSections label="Memuat pengaturan Tentang & Visi-Misi…" />
          ) : (
            <AboutVisionTab
              data={aboutVisionContent}
              isSaving={upsertSetting.isPending}
              onSave={async (updated) => {
                await upsertSetting.mutateAsync({
                  key: LANDING_SETTING_KEYS.ABOUT_VISION,
                  valueObj: updated,
                });
              }}
            />
          )}
        </>
      )}
    </DashboardPageShell>
  );
}
