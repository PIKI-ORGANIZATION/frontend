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
  DashboardTabsList,
  DashboardTabsTrigger,
} from "@/components/dashboard/ui/dashboard-primitives";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { resolveLandingCmsAccess } from "@/lib/rbac";
import { cn } from "@/lib/utils";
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

  const historyStats = useMemo(() => {
    let published = 0;
    let draft = 0;
    for (const item of historyEvents) {
      if (item.status === "PUBLISHED") published++;
      else if (item.status === "DRAFT") draft++;
    }
    return { total: historyEvents.length, published, draft };
  }, [historyEvents]);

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
        <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-border/60">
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
        title="CMS Landing Page"
        description="Kelola teks hero banner, profil pengantar, visi misi, dan linimasa sejarah yang tampil pada beranda publik PIKI."
        actions={
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-card px-4 text-[13.5px] font-medium text-foreground border border-black/[0.04] dark:border-border/60 transition-colors hover:bg-card/80 cursor-pointer"
          >
            <span>Buka Halaman Publik</span>
            <ExternalLink
              className="h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
          </Link>
        }
      />

      {/* 2. Floating Pill Tab Bar & Contextual Stats */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={currentTab}
          onValueChange={(value) => setActiveTab(value as LandingTabKey)}
        >
          <div className="flex items-center">
            <DashboardTabsList aria-label="Bagian CMS Landing Page">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isSelected = currentTab === tab.id;
                return (
                  <DashboardTabsTrigger key={tab.id} value={tab.id}>
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                    {typeof tab.count === "number" && (
                      <span
                        className={cn(
                          "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums transition-colors",
                          isSelected
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : "bg-dashboard-surface text-muted-foreground dark:bg-muted",
                        )}
                      >
                        {tab.count}
                      </span>
                    )}
                  </DashboardTabsTrigger>
                );
              })}
            </DashboardTabsList>
          </div>
        </Tabs>

        {currentTab === "history" && (
          <div className="inline-flex w-fit items-center gap-4 rounded-full border border-black/[0.04] bg-card px-4 py-2 text-xs text-muted-foreground dark:border-border/60">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-primary"
                aria-hidden="true"
              />
              <span>Total</span>
              <strong className="font-mono font-semibold tabular-nums text-foreground">
                {historyStats.total}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              <span>Tayang</span>
              <strong className="font-mono font-semibold tabular-nums text-foreground">
                {historyStats.published}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-amber-500"
                aria-hidden="true"
              />
              <span>Draf</span>
              <strong className="font-mono font-semibold tabular-nums text-foreground">
                {historyStats.draft}
              </strong>
            </span>
          </div>
        )}
      </div>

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
