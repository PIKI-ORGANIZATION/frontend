"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardSurfaceCard,
  DashboardTabsList,
  DashboardTabsTrigger,
  dashboardGhostButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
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
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { isSuperAdmin } from "@/lib/rbac";
import { cn } from "@/lib/utils";

type StatusTone = NonNullable<
  React.ComponentProps<typeof StatusDotPill>["tone"]
>;

function formatRoleLabel(role: string): string {
  const map: Record<string, string> = {
    SUPER_ADMIN: "Super Admin (DPP)",
    ADMIN_DPP: "Admin DPP",
    ADMIN_DPD: "Admin DPD",
    ADMIN_DPC: "Admin DPC",
    ADMIN_CABANG: "Admin Wilayah / Cabang",
    EDITOR: "Editor Publikasi",
    ANGGOTA: "Anggota",
    MEMBER: "Anggota",
  };
  if (map[role]) return map[role];
  return role
    .toLowerCase()
    .split("_")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function resolveAccountStatus(status?: string | null): {
  label: string;
  tone: StatusTone;
} {
  switch (status) {
    case "ACTIVE":
      return { label: "Aktif", tone: "positive" };
    case "PENDING":
      return { label: "Menunggu", tone: "warning" };
    case "SUSPENDED":
    case "INACTIVE":
      return { label: "Nonaktif", tone: "danger" };
    default:
      return { label: status || "Tidak Diketahui", tone: "neutral" };
  }
}

function PengaturanSkeleton() {
  return (
    <DashboardPageShell>
      <SkeletonGroup label="Memuat pengaturan akun..." className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" style={shimmerDelay(1)} />
        </div>

        <div className="grid grid-cols-1 gap-5 rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3.5 w-24" style={shimmerDelay(i)} />
              <Skeleton className="h-5 w-40" style={shimmerDelay(i + 1)} />
              <Skeleton className="h-3.5 w-32" style={shimmerDelay(i + 2)} />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent lg:col-span-4">
            <div className="flex flex-col items-center space-y-4">
              <Skeleton className="size-36 rounded-full" />
              <Skeleton className="h-5 w-28" style={shimmerDelay(1)} />
              <Skeleton className="h-10 w-full rounded-full" style={shimmerDelay(2)} />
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
    </DashboardPageShell>
  );
}

export default function DashboardPengaturanPage() {
  const { user } = useCurrentUser();
  const { data: profile, isLoading, error, refetch } = useGetProfile();
  const [activeTab, setActiveTab] = useState<"profil" | "keamanan">("profil");

  if (isLoading) {
    return <PengaturanSkeleton />;
  }

  if (error || !profile) {
    return (
      <DashboardPageShell>
        <DashboardPageHeader
          title="Pengaturan Akun"
          description="Kelola informasi akun administrator, profil keanggotaan, dan keamanan kata sandi."
        />
        <DashboardSurfaceCard>
          <div className="space-y-4">
            <FormAlert
              variant="error"
              title="Gagal memuat pengaturan akun"
              message={
                error?.message ||
                "Terjadi kendala saat mengambil data akun Anda. Silakan muat ulang."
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
      </DashboardPageShell>
    );
  }

  const hasAnggotaProfile = Boolean(profile.anggotaUuid);
  const accountStatus = resolveAccountStatus(profile.statusAkun);
  const scopeLabel = isSuperAdmin(user)
    ? "DPP Pusat (Nasional)"
    : user?.tingkat === "DPD"
      ? `Admin DPD ${user.cabang || ""}`.trim()
      : user?.tingkat === "DPC"
        ? `Admin DPC ${user.cabang || ""}`.trim()
        : user?.cabang || "Administrator";

  const roleLabels = (user?.roles ?? []).map(formatRoleLabel);
  const wilayahLabel =
    user?.cabang || profile.cabang?.namaCabang || "DPP Pusat";

  return (
    <DashboardPageShell>
      {/* 1. Header Bersih (tanpa badge dekoratif di sebelah H1) */}
      <DashboardPageHeader
        title="Pengaturan Akun"
        description={`Kelola informasi akun, profil keanggotaan, dan keamanan kata sandi Anda · ${scopeLabel}.`}
      />

      {/* 2. Ringkasan Akun Login (Tonal Borderless, tanpa ikon kotak dekoratif) */}
      <DashboardSurfaceCard bodyClassName="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:divide-x sm:divide-border/40">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            Akun &amp; Status
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-[15px] font-semibold text-foreground">
              {profile.namaLengkap || profile.username}
            </p>
            <StatusDotPill
              label={accountStatus.label}
              tone={accountStatus.tone}
            />
          </div>
          <p className="truncate font-mono text-xs text-muted-foreground">
            @{profile.username}
          </p>
        </div>

        <div className="min-w-0 space-y-1.5 sm:pl-6">
          <p className="text-xs font-medium text-muted-foreground">
            Email &amp; Nomor KTA
          </p>
          <p className="truncate text-[15px] font-semibold text-foreground">
            {profile.email}
          </p>
          <p className="truncate font-mono text-xs tabular-nums text-muted-foreground">
            {profile.noKta ? `KTA ${profile.noKta}` : "Akun administrator"}
          </p>
        </div>

        <div className="min-w-0 space-y-1.5 sm:pl-6">
          <p className="text-xs font-medium text-muted-foreground">
            Cakupan Wilayah &amp; Peran
          </p>
          <p className="truncate text-[15px] font-semibold text-foreground">
            {wilayahLabel}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {roleLabels.length > 0 ? roleLabels.join(" · ") : "Administrator"}
          </p>
        </div>
      </DashboardSurfaceCard>

      {/* 3. Konten Utama */}
      {hasAnggotaProfile ? (
        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as "profil" | "keamanan")}
          className="space-y-6"
        >
          <DashboardTabsList aria-label="Kategori pengaturan akun">
            <DashboardTabsTrigger value="profil">
              Profil &amp; Biodata
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="keamanan">
              Keamanan Akun
            </DashboardTabsTrigger>
          </DashboardTabsList>

          <TabsContent value="profil" className="mt-0">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="lg:sticky lg:top-6 lg:col-span-4">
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
      ) : (
        <div className="max-w-3xl space-y-5">
          <FormAlert
            variant="info"
            title="Akun Administrator Struktural (Non-Anggota)"
            message="Akun ini dibuat khusus untuk pengelolaan sistem dan tidak terhubung ke profil KTA anggota perorangan. Anda dapat memperbarui kata sandi keamanan akun di bawah ini."
          />

          <DashboardSurfaceCard>
            <PasswordForm />
          </DashboardSurfaceCard>
        </div>
      )}
    </DashboardPageShell>
  );
}
