"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  DashboardPageHeader,
  DashboardSurfaceCard,
  DashboardTabsList,
  DashboardTabsTrigger,
  dashboardGhostButtonClass,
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
import { cn } from "@/lib/utils";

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

        <Skeleton className="h-11 w-64 rounded-full" style={shimmerDelay(1)} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent lg:col-span-4">
            <div className="flex flex-col items-center space-y-4">
              <Skeleton className="size-36 rounded-full" />
              <Skeleton className="h-5 w-28" style={shimmerDelay(1)} />
              <Skeleton
                className="h-10 w-full rounded-full"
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
          description="Perbarui foto profil, informasi biodata keanggotaan, dan keamanan kata sandi akun Anda."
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
              className={cn(dashboardGhostButtonClass, "gap-1.5")}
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
    <div className="space-y-6">
      <DashboardPageHeader
        title="Profil Saya"
        description="Perbarui foto profil, informasi biodata keanggotaan, dan keamanan kata sandi akun Anda."
      />

      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as "profil" | "keamanan")}
        className="space-y-6"
      >
        <DashboardTabsList aria-label="Kategori pengaturan profil">
          <DashboardTabsTrigger value="profil">
            Profil &amp; Biodata
          </DashboardTabsTrigger>
          <DashboardTabsTrigger value="keamanan">
            Keamanan Akun
          </DashboardTabsTrigger>
        </DashboardTabsList>

        <TabsContent value="profil" className="mt-0">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:sticky lg:top-24 lg:col-span-4">
              <PhotoUploadCard
                currentImageUrl={profile.profileImg}
                namaLengkap={profile.namaLengkap || profile.username}
              />
            </div>

            <DashboardSurfaceCard className="lg:col-span-8">
              <ProfileForm profile={profile} />
            </DashboardSurfaceCard>
          </div>
        </TabsContent>

        <TabsContent value="keamanan" className="mt-0">
          <DashboardSurfaceCard className="max-w-3xl">
            <PasswordForm />
          </DashboardSurfaceCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
