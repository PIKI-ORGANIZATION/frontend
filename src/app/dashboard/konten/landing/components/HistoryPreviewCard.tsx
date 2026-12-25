"use client";

import React from "react";
import Image from "next/image";
import { MapPin, User } from "lucide-react";
import { HistoryEvent } from "../types";
import { getSafeImageSrc } from "@/features/galeri/types";
import {
  StatusDotPill,
  type StatusPillTone,
} from "@/components/dashboard/ui/dashboard-sheet";

interface HistoryPreviewCardProps {
  event: HistoryEvent;
}

export function HistoryPreviewCard({ event }: HistoryPreviewCardProps) {
  const statusMeta: { label: string; tone: StatusPillTone } =
    event.status === "PUBLISHED"
      ? { label: "Tayang", tone: "positive" }
      : event.status === "ARCHIVED"
        ? { label: "Arsip", tone: "neutral" }
        : { label: "Draf", tone: "warning" };

  return (
    <article className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
      <div className="flex items-center justify-between border-b border-border/50 px-5 py-3.5">
        <span className="text-xs font-medium text-muted-foreground">
          Pratinjau Linimasa Publik
        </span>
        <StatusDotPill label={statusMeta.label} tone={statusMeta.tone} />
      </div>

      {/* Foto 16:10 bersih */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        <Image
          src={getSafeImageSrc(event.image, "/footage/image1.webp")}
          alt={event.title}
          fill
          sizes="(max-width: 768px) 100vw, 420px"
          unoptimized={
            event.image.startsWith("data:") || event.image.startsWith("blob:")
          }
          className="object-cover"
        />
      </div>

      {/* Konten Teks */}
      <div className="space-y-2.5 p-5">
        <div className="flex items-center gap-3">
          <span className="font-mono text-2xl font-bold leading-none tracking-tight text-primary tabular-nums">
            {event.year}
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-border/60" />
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            #{event.order}
          </span>
        </div>

        <h4 className="text-base font-semibold leading-snug tracking-tight text-foreground">
          {event.title}
        </h4>

        <p className="line-clamp-4 text-[13px] leading-relaxed text-muted-foreground">
          {event.desc}
        </p>

        {(event.location || event.keyFigure) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/50 pt-3 text-xs text-muted-foreground">
            {event.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">{event.location}</span>
              </span>
            )}
            {event.keyFigure && (
              <span className="inline-flex items-center gap-1.5">
                <User
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="truncate">{event.keyFigure}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
