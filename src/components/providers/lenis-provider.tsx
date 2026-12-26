"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/**
 * Menyinkronkan scroll Lenis dengan GSAP ScrollTrigger dan me-refresh kalkulasi
 * trigger secara otomatis saat konten asinkron (berita, statistik, struktur,
 * program kerja, galeri) selesai dimuat dan mengubah tinggi dokumen.
 */
function LenisScrollTriggerSync({ pathname }: { pathname: string | null }) {
  useLenis(() => {
    ScrollTrigger.update();
  });

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    let refreshTimer = 0;
    const scheduleRefresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 140);
    };

    scheduleRefresh();

    if (typeof ResizeObserver === "undefined") {
      return () => window.clearTimeout(refreshTimer);
    }

    let lastHeight = document.body.scrollHeight;
    const observer = new ResizeObserver(() => {
      const nextHeight = document.body.scrollHeight;
      if (Math.abs(nextHeight - lastHeight) > 24) {
        lastHeight = nextHeight;
        scheduleRefresh();
      }
    });
    observer.observe(document.body);

    return () => {
      window.clearTimeout(refreshTimer);
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}

export function LenisProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prefersReducedMotion = usePrefersReducedMotion();
  const isDashboard = pathname?.startsWith("/dashboard");

  // Di dashboard admin (banyak tabel, drawer, dan dialog) atau saat pengguna
  // memilih reduced motion, gunakan native scroll agar fokus dan performa tetap optimal.
  if (isDashboard || prefersReducedMotion) {
    return <>{children}</>;
  }

  return (
    <ReactLenis root options={{ lerp: 0.1, duration: 1.15, smoothWheel: true }}>
      <LenisScrollTriggerSync pathname={pathname} />
      {children}
    </ReactLenis>
  );
}
