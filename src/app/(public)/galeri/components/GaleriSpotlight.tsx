"use client";

import { Play, Calendar, MapPin, Clock, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  TiltedGridHero,
  type TiltedGridImage,
} from "@/components/ui/tilted-grid-hero";
import { SPOTLIGHT_HERO_IMAGES } from "../data/galeriData";
import { formatTanggalIndo } from "@/features/galeri/types";
import type { MediaItem } from "../types";

interface GaleriSpotlightProps {
  item: MediaItem;
  images?: TiltedGridImage[];
  onSelect: (item: MediaItem) => void;
  onShare: (item: MediaItem, e?: React.MouseEvent) => void;
  hasCopied: boolean;
}

export function GaleriSpotlight({
  item,
  images = SPOTLIGHT_HERO_IMAGES,
  onSelect,
  onShare,
  hasCopied,
}: GaleriSpotlightProps) {
  return (
    <TiltedGridHero
      images={images}
      speed={7}
      tileHeight={28}
      aspectRatio={16 / 9}
      gap={6}
      axis={48}
      curve={75}
      fade={14}
      className="relative w-full h-145 sm:h-155 md:h-160 overflow-hidden mb-16 pb-8"
    >
      {/* Ambient Gradient & Vignette for Contrast & Glassmorphism Depth */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/25 dark:from-background dark:via-background/70 dark:to-background/35 z-1"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,var(--color-background)_100%)] opacity-70 z-1"
      />

      {/* Foreground Content Layer */}
      <div className="relative z-10 flex flex-col justify-between h-full p-6 sm:p-8 md:p-10">
        {/* Center Interactive Play Button Stage */}
        <div className="my-auto flex flex-col items-center justify-center px-4 text-center">
          <button
            type="button"
            onClick={() => onSelect(item)}
            aria-label={`Tonton video ${item.title}`}
            className="group/play relative flex size-16 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform duration-300 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:size-20"
          >
            <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
          </button>
        </div>

        {/* Bottom Content Details Card */}
        <div className="mx-auto w-full max-w-4xl">
          <div className="flex flex-col justify-between gap-5 rounded-2xl border border-black/[0.04] bg-card/90 p-5 backdrop-blur-xl dark:border-white/10 dark:bg-card/90 sm:p-7 md:flex-row md:items-center">
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1 font-mono font-medium tabular-nums">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatTanggalIndo(item.tanggal)}
                </span>
                {item.lokasi && (
                  <>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {item.lokasi}
                    </span>
                  </>
                )}
                {item.duration && (
                  <span className="flex items-center gap-1 font-mono tabular-nums sm:hidden">
                    · <Clock className="h-3.5 w-3.5" /> {item.duration}
                  </span>
                )}
              </div>

              <h3
                onClick={() => onSelect(item)}
                className="cursor-pointer text-base font-bold leading-snug tracking-tight text-foreground transition-colors hover:text-primary sm:text-lg md:text-xl"
              >
                {item.title}
              </h3>

              <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {item.deskripsi}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 self-start md:self-center">
              <Button
                type="button"
                variant="ghost"
                onClick={(e) => onShare(item, e)}
                className="h-10 cursor-pointer gap-2 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground hover:bg-muted"
              >
                {hasCopied ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Share2 className="h-4 w-4" />
                )}
                <span>{hasCopied ? "Tersalin" : "Bagikan"}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </TiltedGridHero>
  );
}
