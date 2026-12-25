"use client";

import { VisionMissionSection } from "@/components/landing/profil/VisionMissionSection";
import { HistorySection } from "@/components/landing/profil/HistorySection";
import { StructureSection } from "@/components/landing/profil/StructureSection";
import { ContactSection } from "@/components/landing/profil/ContactSection";
import { PageHeader } from "@/components/ui/page-header";
import { usePublicLandingSettings } from "@/features/page-setting/hooks/usePageSettings";

export default function OrganisasiPage() {
  const { aboutVision } = usePublicLandingSettings();

  return (
    <main className="flex w-full flex-col bg-background">
      {/* Header Section */}
      <section className="mx-auto w-full max-w-7xl flex-1 px-5 pb-16 pt-32 md:px-10 md:pb-24 md:pt-40">
        <PageHeader
          eyebrow={aboutVision.aboutTagline}
          title={`${aboutVision.aboutTitle} ${aboutVision.aboutHighlight}`.trim()}
          description={aboutVision.aboutDescription}
        />
      </section>

      {/* Visi Misi Section (Reusable) */}
      <VisionMissionSection />

      {/* Sejarah Section (Reusable) */}
      <HistorySection />

      {/* Struktur Organisasi Section */}
      <StructureSection />

      {/* Contact Section */}
      <ContactSection />
    </main>
  );
}
