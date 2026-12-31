"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  DashboardPageHeader,
  DashboardSurfaceCard,
  DashboardTabsList,
  DashboardTabsTrigger,
} from "@/components/dashboard/ui/dashboard-primitives";
import { PasswordForm } from "@/components/portal/pengaturan/PasswordForm";
import { PhotoUploadCard } from "@/components/portal/pengaturan/PhotoUploadCard";
import { ProfileForm } from "@/components/portal/pengaturan/ProfileForm";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SkeletonGroup,
  shimmerDelay,
} from "@/components/ui/skeleton-presets";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useGetProfile } from "@/hooks/api/useProfile";

export default function PengaturanPortalPage() {
  const { data: profile, isLoading, error, refetch } = useGetProfile();
  const [activeTab, setActiveTab] = useState<"profil" | "keamanan">("profil");

  if (isLoading) {
    return (
      <SkeletonGroup label="Memuat profil anggota..." className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-80 max-w-full" style={shimmerDelay(1)} />
        </div>

        <Skeleton className="h-11 w-64 rounded-xl" style={shimmerDelay(1)} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent lg:col-span-4">
            <div className="flex flex-col items-center space-y-4">
              <Skeleton className="size-36 rounded-full" />
              <Skeleton className="h-5 w-32" style={shimmerDelay(1)} />
              <Skeleton
                className="h-10 w-full rounded-xl"
                style={shimmerDelay(2)}
              />
            </div>
          </div>

          <div className="space-y-5 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent lg:col-span-8">
            <Skeleton className="h-5 w-48" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-10 w-full rounded-xl"
                  style={shimmerDelay(i)}
                />
              ))}
            </div>
          </div>
        </div>
      </SkeletonGroup>
    );
  }

  if (error || !profile) {
    return (
      <div className="space-y-6">
        <DashboardPageHeader
          title="Profil Saya"
          description="Perbarui foto profil, biodata keanggotaan, dan kata sandi akun Anda."
        />
        <DashboardSurfaceCard className="max-w-2xl">
          <div className="space-y-4">
            <FormAlert
              variant="error"
              title="Gagal memuat profil"
              message={
                error?.message ||
                "Terjadi kendala saat mengambil data profil Anda. Silakan coba muat ulang."
              }
            />
            <Button
              type="button"
              variant="ghost"
              onClick={() => refetch()}
              className="min-h-11 sm:min-h-10 cursor-pointer gap-1.5 rounded-xl bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Coba Lagi</span>
            </Button>
          </div>
        </DashboardSurfaceCard>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardPageHeader
        title="Profil Saya"
        description="Perbarui foto profil, biodata keanggotaan, dan kata sandi akun Anda."
      />

      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as "profil" | "keamanan")}
        className="space-y-5 sm:space-y-6"
      >
        <DashboardTabsList
          aria-label="Kategori pengaturan profil"
          className="grid w-full grid-cols-2 rounded-xl p-1 sm:inline-flex sm:w-auto"
        >
          <DashboardTabsTrigger
            value="profil"
            className="min-h-11 sm:min-h-9 justify-center rounded-lg text-foreground/70"
          >
            Profil &amp; Biodata
          </DashboardTabsTrigger>
          <DashboardTabsTrigger
            value="keamanan"
            className="min-h-11 sm:min-h-9 justify-center rounded-lg text-foreground/70"
          >
            Keamanan Akun
          </DashboardTabsTrigger>
        </DashboardTabsList>

        <TabsContent value="profil" className="mt-0">
          <div className="grid grid-cols-1 items-start gap-5 sm:gap-6 lg:grid-cols-12">
            <div className="lg:sticky lg:top-24 lg:col-span-4">
              <PhotoUploadCard profile={profile} />
            </div>

            <DashboardSurfaceCard className="p-4 sm:p-6 lg:col-span-8">
              <ProfileForm profile={profile} />
            </DashboardSurfaceCard>
          </div>
        </TabsContent>

        <TabsContent value="keamanan" className="mt-0">
          <DashboardSurfaceCard className="max-w-3xl p-4 sm:p-6">
            <PasswordForm />
          </DashboardSurfaceCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
