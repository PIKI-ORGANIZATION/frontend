"use client";

import { useMemo } from "react";
import TiltStackScroll, {
  type TiltStackCard,
} from "@/components/ui/tilt-stack-scroll";
import { useSejarah } from "@/features/sejarah/hooks/useSejarah";
import { getSafeImageSrc } from "@/features/galeri/types";

const MILESTONE_ACCENTS = [
  "#60a5fa", // blue-400
  "#38bdf8", // sky-400
  "#818cf8", // indigo-400
  "#34d399", // emerald-400
  "#93c5fd", // blue-300
] as const;

export function HistorySection() {
  const { events } = useSejarah({ fallbackIfEmpty: true, publicMode: true });

  const cards = useMemo<TiltStackCard[]>(
    () =>
      events.map((item, idx) => {
        const tags = [item.location, item.keyFigure].filter(
          (val): val is string => Boolean(val && val.trim()),
        );
        const kicker = item.location
          ? `${item.year} · ${item.location}`
          : `Tahun ${item.year}`;

        return {
          id: item.id || `sejarah-${idx}`,
          title: item.title,
          description: item.desc,
          image: getSafeImageSrc(item.image, "/footage/image1.webp"),
          alt: `${item.year} — ${item.title}`,
          kicker,
          tags: tags.length > 0 ? tags : undefined,
          price: item.year,
          priceNote: "Tonggak Sejarah",
          accent: MILESTONE_ACCENTS[idx % MILESTONE_ACCENTS.length],
        };
      }),
    [events],
  );

  if (cards.length === 0) return null;

  return (
    <TiltStackScroll
      cards={cards}
      eyebrow="Perjalanan Organisasi"
      heading="Sejarah PIKI"
      height="100svh"
      snap={false}
    />
  );
}
