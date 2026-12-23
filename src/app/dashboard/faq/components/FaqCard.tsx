"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { FaqApiItem, FAQ_KATEGORI_LABELS } from "@/features/faq/types";
import { getFaqViewStatus } from "@/features/faq/utils";
import { cn } from "@/lib/utils";
import { FaqRowActions } from "./FaqRowActions";
import { FaqRowHandlers, FaqRowPermissions } from "./faq-view.types";

interface FaqCardProps {
  item: FaqApiItem;
  cabangLabel?: string;
  canWrite: boolean;
  permissions: FaqRowPermissions;
  handlers: FaqRowHandlers;
}

/** Baris FAQ expandable bersih di dalam unified card. */
export function FaqCard({
  item,
  cabangLabel,
  canWrite,
  permissions,
  handlers,
}: FaqCardProps) {
  const [expanded, setExpanded] = useState(false);
  const viewStatus = getFaqViewStatus(item);
  const isArchived = viewStatus === "ARCHIVED";

  const statusMeta =
    viewStatus === "PUBLISHED"
      ? { label: "Tayang", tone: "positive" as const }
      : viewStatus === "ARCHIVED"
        ? { label: "Arsip", tone: "neutral" as const }
        : { label: "Draf", tone: "warning" as const };

  return (
    <article
      className={cn(
        "group px-4 py-4 transition-colors hover:bg-dashboard-surface/55 sm:px-5",
        expanded && "bg-dashboard-surface/40",
        isArchived && "opacity-70",
      )}
    >
      {/* Baris atas: judul expandable dan menu ⋮ */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-foreground">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="flex w-full cursor-pointer items-start gap-2.5 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronRight
              className={cn(
                "mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:text-foreground",
                expanded && "rotate-90 text-primary",
              )}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">{item.pertanyaan}</span>
          </button>
        </h3>

        <FaqRowActions
          item={item}
          canWrite={canWrite}
          permissions={permissions}
          handlers={handlers}
        />
      </div>

      {/* Preview ringkas 1 baris saat tertutup */}
      {!expanded && (
        <p className="mt-1 line-clamp-1 pl-6.5 pr-8 text-[13.5px] leading-relaxed text-muted-foreground">
          {item.jawaban}
        </p>
      )}

      {/* Detail jawaban lengkap */}
      <div
        className="faq-expand-body pl-6.5 pr-8"
        data-open={expanded ? "true" : "false"}
        aria-hidden={!expanded}
      >
        <div className="mt-2.5 border-t border-border/40 pt-3">
          <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-foreground/90">
            {item.jawaban}
          </p>
        </div>
      </div>

      {/* Footer metadata ringkas: 1 status pill + teks metadata dipisah titik */}
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 pl-6.5 text-xs text-muted-foreground">
        <StatusDotPill label={statusMeta.label} tone={statusMeta.tone} />

        <span className="font-medium text-foreground/80">
          {FAQ_KATEGORI_LABELS[item.kategori] ?? item.kategori}
        </span>

        {cabangLabel && (
          <>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span className="max-w-[200px] truncate">{cabangLabel}</span>
          </>
        )}

        <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground/75">
          #{item.urutan}
        </span>
      </div>
    </article>
  );
}
