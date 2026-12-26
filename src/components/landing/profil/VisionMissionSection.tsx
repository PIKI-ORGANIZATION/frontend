"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { Target, Compass } from "lucide-react";
import { usePublicLandingSettings } from "@/features/page-setting/hooks/usePageSettings";
import { BlurRevealText, ScrollReveal } from "@/components/ui/blur-reveal-text";

export function VisionMissionSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const visionRef = useRef<HTMLDivElement>(null);
  const missionRef = useRef<HTMLDivElement>(null);
  const { aboutVision } = usePublicLandingSettings();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (!containerRef.current || !visionRef.current || !missionRef.current)
      return;

    const mm = gsap.matchMedia();

    mm.add(
      "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
      () => {
        // Desktop: Pin Visi lalu Misi naik menimpanya (parallax sheet overlap)
        ScrollTrigger.create({
          trigger: containerRef.current,
          start: "top top",
          end: "bottom bottom",
          pin: visionRef.current,
          pinSpacing: false,
          invalidateOnRefresh: true,
        });

        gsap.to(visionRef.current, {
          opacity: 0.2,
          scale: 0.95,
          y: -100,
          ease: "none",
          force3D: true,
          scrollTrigger: {
            trigger: missionRef.current,
            start: "top bottom",
            end: "top top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      },
    );

    return () => mm.revert();
  }, []);

  return (
    <section ref={containerRef} className="relative w-full bg-background">
      {/* Visi Section (Pinned on Desktop) */}
      <div
        ref={visionRef}
        className="relative z-0 flex min-h-screen w-full items-center justify-center bg-muted/30 py-16 will-change-transform md:py-24"
      >
        <div className="flex max-w-5xl flex-col items-center gap-8 px-6 md:flex-row md:gap-20">
          <ScrollReveal y={20}>
            <div className="group relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-primary/10 md:h-48 md:w-48">
              <div className="absolute inset-0 translate-y-full bg-primary/20 transition-transform duration-700 ease-out group-hover:translate-y-0" />
              <Compass className="relative z-10 h-10 w-10 text-primary md:h-24 md:w-24" />
            </div>
          </ScrollReveal>
          <div className="flex flex-col gap-4 text-center md:gap-6 md:text-left">
            <BlurRevealText
              as="h2"
              text={aboutVision.visionTitle}
              className="text-3xl font-bold tracking-tight sm:text-4xl md:text-6xl lg:text-7xl"
            />
            <ScrollReveal delay={0.14} y={16}>
              <p className="text-lg font-light leading-snug text-muted-foreground sm:text-xl md:text-3xl">
                {aboutVision.visionText}
              </p>
            </ScrollReveal>
          </div>
        </div>
      </div>

      {/* Misi Section (Scrolls over Visi) */}
      <div
        ref={missionRef}
        className="relative z-10 flex min-h-screen w-full items-center rounded-t-[2.5rem] bg-card py-16 md:rounded-t-[5rem] md:py-32"
      >
        <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-[1fr_1.5fr] lg:gap-24">
          <div className="flex h-fit flex-col gap-4 md:gap-6 lg:sticky lg:top-32">
            <ScrollReveal y={16}>
              <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 md:mb-4 md:h-20 md:w-20 md:rounded-3xl">
                <Target className="h-8 w-8 text-primary md:h-10 md:w-10" />
              </div>
            </ScrollReveal>
            <BlurRevealText
              as="h2"
              text="Misi Organisasi"
              className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl"
            />
            <div className="mt-2 h-1 w-16 rounded-full bg-primary md:w-20" />
            <ScrollReveal delay={0.14} y={14}>
              <p className="mt-2 text-base font-light leading-relaxed text-muted-foreground sm:text-lg md:mt-4 md:text-xl">
                Arah gerak PIKI dalam penguatan SDM, kajian kebangsaan, dan
                pelayanan sosial bersama gereja serta masyarakat.
              </p>
            </ScrollReveal>
          </div>

          <div className="flex flex-col gap-8 pt-2 md:gap-12 md:pt-4 lg:gap-16">
            {aboutVision.missionPoints.map((text, i) => (
              <ScrollReveal key={i} delay={i * 0.08} y={24}>
                <div className="group flex gap-4 md:gap-6">
                  <span className="font-mono text-4xl font-bold text-border transition-colors duration-500 group-hover:text-primary sm:text-5xl md:text-7xl">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="pt-1 text-base font-medium leading-relaxed text-foreground sm:text-lg md:pt-4 md:text-2xl">
                    {text}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
