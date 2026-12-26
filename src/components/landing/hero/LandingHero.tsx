"use client";

import {
  ColdEmailCrowdHero,
  DEFAULT_PIKI_REACHES,
} from "@/components/ui/cold-email-crowd-hero";
import { usePublicLandingSettings } from "@/features/page-setting/hooks/usePageSettings";

export function LandingHero() {
  const { hero } = usePublicLandingSettings();

  return (
    <ColdEmailCrowdHero
      eyebrow={hero.eyebrow || "Persatuan Intelegensia Kristen Indonesia"}
      title={hero.title || "Sistem Informasi"}
      highlight={hero.highlight || "KTA Digital"}
      subtitle={
        hero.subtitle ||
        "Platform keanggotaan terpadu — pendataan, verifikasi, dan administrasi organisasi secara digital."
      }
      primary={{
        label: hero.primaryCtaText || "Daftar Anggota",
        href: hero.primaryCtaUrl || "/register",
      }}
      secondary={{
        label: hero.secondaryCtaText || "Masuk Portal",
        href: hero.secondaryCtaUrl || "/login",
      }}
      beaconLogoSrc="/logo1.png"
      beaconLogoAlt="Logo DPP PIKI"
      data={DEFAULT_PIKI_REACHES}
    />
  );
}
