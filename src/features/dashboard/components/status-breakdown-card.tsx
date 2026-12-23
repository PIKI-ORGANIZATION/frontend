"use client";

import React, { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Cell, Pie, PieChart } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardSurfaceCard } from "@/components/dashboard/ui/dashboard-primitives";
import type { LabelCountItem } from "@/types/cms";
import {
  type StatusDomain,
  resolveStatusMeta,
  sumLabelCounts,
} from "./satu-data.constants";

export interface StatusBreakdownItemPayload {
  key: string;
  label: string;
  value: number;
  percent: number;
}

interface StatusBreakdownCardProps {
  title: string;
  description?: string;
  domain: StatusDomain;
  items: LabelCountItem[];
  variant?: "bars" | "donut";
  unitLabel?: string;
  emptyText?: string;
  action?: React.ReactNode;
  isLoading?: boolean;
  className?: string;
  onSelectItem?: (item: StatusBreakdownItemPayload) => void;
}

export function StatusBreakdownCard({
  title,
  description,
  domain,
  items,
  variant = "bars",
  unitLabel = "data",
  emptyText = "Belum ada data untuk ditampilkan.",
  action,
  isLoading = false,
  className,
  onSelectItem,
}: StatusBreakdownCardProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const normalized = useMemo(() => {
    const total = sumLabelCounts(items);
    const rows = [...items]
      .sort((a, b) => b.jumlah - a.jumlah)
      .map((item, idx) => {
        const meta = resolveStatusMeta(domain, item.label, idx);
        const percent = total > 0 ? Math.round((item.jumlah / total) * 100) : 0;
        return {
          key: item.label,
          name: meta.label,
          value: item.jumlah,
          percent,
          fill: meta.color,
        };
      });

    const config: ChartConfig = {
      value: { label: unitLabel },
    };
    for (const row of rows) {
      config[row.name] = { label: row.name, color: row.fill };
    }

    return { total, rows, config };
  }, [items, domain, unitLabel]);

  const handleSelect = (row: (typeof normalized.rows)[number]) => {
    if (!onSelectItem) return;
    onSelectItem({
      key: row.key,
      label: row.name,
      value: row.value,
      percent: row.percent,
    });
  };

  return (
    <DashboardSurfaceCard
      title={title}
      description={description}
      action={action}
      className={className}
    >
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3.5 w-16" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : normalized.rows.length === 0 || normalized.total === 0 ? (
        <div className="flex min-h-[180px] items-center justify-center rounded-xl bg-dashboard-surface/60 px-4 text-center text-[13px] text-muted-foreground dark:bg-muted/30">
          {emptyText}
        </div>
      ) : variant === "donut" ? (
        <div className="grid grid-cols-1 items-center gap-6 @md:grid-cols-12">
          <div className="relative flex h-[220px] w-full items-center justify-center @md:col-span-5">
            <ChartContainer
              config={normalized.config}
              className="aspect-square h-full w-full"
            >
              <PieChart>
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      hideLabel
                      hint={
                        onSelectItem
                          ? `Klik untuk lihat daftar ${unitLabel} →`
                          : undefined
                      }
                    />
                  }
                />
                <Pie
                  data={normalized.rows}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={2}
                  stroke="var(--card)"
                  strokeWidth={2}
                  onMouseEnter={(_, index) =>
                    setActiveKey(normalized.rows[index]?.key ?? null)
                  }
                  onMouseLeave={() => setActiveKey(null)}
                  onClick={(_, index) => {
                    const row = normalized.rows[index];
                    if (row) handleSelect(row);
                  }}
                >
                  {normalized.rows.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.fill}
                      opacity={activeKey && activeKey !== entry.key ? 0.3 : 1}
                      className="cursor-pointer transition-opacity duration-200"
                    />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-xl font-semibold tabular-nums text-foreground">
                {normalized.total.toLocaleString("id-ID")}
              </span>
              <span className="text-[11px] text-muted-foreground">
                Total {unitLabel}
              </span>
            </div>
          </div>

          <ul className="space-y-1.5 @md:col-span-7">
            {normalized.rows.map((row) => {
              const isHighlighted = activeKey === row.key;
              return (
                <li key={row.key}>
                  <button
                    type="button"
                    disabled={!onSelectItem}
                    onMouseEnter={() => setActiveKey(row.key)}
                    onMouseLeave={() => setActiveKey(null)}
                    onClick={() => handleSelect(row)}
                    aria-label={
                      onSelectItem
                        ? `Lihat daftar ${unitLabel} berstatus ${row.name} (${row.value})`
                        : undefined
                    }
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      onSelectItem ? "cursor-pointer" : "cursor-default"
                    } ${
                      isHighlighted
                        ? "bg-dashboard-surface font-medium dark:bg-muted"
                        : "hover:bg-dashboard-surface/70 dark:hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: row.fill }}
                      />
                      <span className="truncate text-foreground/90">
                        {row.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5 font-mono text-xs tabular-nums">
                      <span className="text-muted-foreground">
                        {row.value.toLocaleString("id-ID")}
                      </span>
                      <span className="w-9 text-right font-semibold text-foreground">
                        {row.percent}%
                      </span>
                      {onSelectItem ? (
                        <ChevronRight
                          className="size-3.5 text-muted-foreground"
                          aria-hidden="true"
                        />
                      ) : null}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <ul className="space-y-2">
          {normalized.rows.map((row) => {
            const inner = (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="flex min-w-0 items-center gap-2 text-foreground/90">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: row.fill }}
                    />
                    <span className="truncate font-medium">{row.name}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 font-mono text-xs tabular-nums">
                    <span className="font-semibold text-foreground">
                      {row.value.toLocaleString("id-ID")}
                    </span>
                    <span className="w-9 text-right text-muted-foreground">
                      {row.percent}%
                    </span>
                    {onSelectItem ? (
                      <ChevronRight
                        className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-dashboard-surface dark:bg-muted"
                  role="progressbar"
                  aria-valuenow={row.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${row.name}: ${row.value} ${unitLabel} (${row.percent}%)`}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(row.percent, row.value > 0 ? 2 : 0)}%`,
                      backgroundColor: row.fill,
                    }}
                  />
                </div>
              </div>
            );

            return (
              <li key={row.key}>
                {onSelectItem ? (
                  <button
                    type="button"
                    onClick={() => handleSelect(row)}
                    aria-label={`Lihat daftar ${unitLabel} berstatus ${row.name} (${row.value})`}
                    className="group block w-full rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-dashboard-surface/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-muted/50 cursor-pointer"
                  >
                    {inner}
                  </button>
                ) : (
                  <div className="px-1 py-1.5">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </DashboardSurfaceCard>
  );
}
