"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonGroup, shimmerDelay } from "@/components/ui/skeleton-presets";
import { FaqStats, FaqViewStatus } from "@/features/faq/utils";
import { cn } from "@/lib/utils";

interface FaqStatsBarProps {
  stats: FaqStats;
  activeStatus: FaqViewStatus;
  onSelectStatus: (status: FaqViewStatus) => void;
  isLoading: boolean;
}

/** Ringkasan status FAQ terpadu dalam satu pill bar interaktif. */
export function FaqStatsBar({
  stats,
  activeStatus,
  onSelectStatus,
  isLoading,
}: FaqStatsBarProps) {
  if (isLoading) {
    return (
      <SkeletonGroup
        label="Memuat ringkasan FAQ…"
        className="inline-flex items-center gap-2 rounded-full bg-card p-1.5"
      >
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            className="h-7 w-24 rounded-full"
            style={shimmerDelay(i)}
          />
        ))}
      </SkeletonGroup>
    );
  }

  const items: {
    status: FaqViewStatus;
    label: string;
    value: number;
    dot: string;
  }[] = [
    { status: "ALL", label: "Semua", value: stats.total, dot: "bg-primary" },
    {
      status: "PUBLISHED",
      label: "Tayang",
      value: stats.published,
      dot: "bg-emerald-500",
    },
    {
      status: "DRAFT",
      label: "Draf",
      value: stats.draft,
      dot: "bg-amber-500",
    },
  ];

  return (
    <div
      role="group"
      aria-label="Ringkasan status FAQ"
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-black/[0.04] bg-card p-1.5 text-xs dark:border-transparent"
    >
      {items.map((item) => {
        const isActive = activeStatus === item.status;
        return (
          <button
            key={item.status}
            type="button"
            aria-pressed={isActive}
            onClick={() =>
              onSelectStatus(
                isActive && item.status !== "ALL" ? "ALL" : item.status,
              )
            }
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
              isActive
                ? "bg-dashboard-surface font-medium text-foreground dark:bg-muted"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span
              className={cn("size-1.5 shrink-0 rounded-full", item.dot)}
              aria-hidden="true"
            />
            <span>{item.label}</span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {item.value}
            </span>
          </button>
        );
      })}
    </div>
  );
}
