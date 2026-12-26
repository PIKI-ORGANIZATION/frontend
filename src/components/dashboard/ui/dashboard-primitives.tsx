"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

/* ============================================================================
 * DashboardPageShell
 * Wrapper standar untuk seluruh halaman di dalam /dashboard/* agar lebar,
 * padding vertikal, dan ritme spacing konsisten dengan floating shell.
 * ========================================================================== */
interface DashboardPageShellProps {
  children: React.ReactNode;
  className?: string;
}

export function DashboardPageShell({
  children,
  className,
}: DashboardPageShellProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[1440px] space-y-6 py-4 sm:py-5 lg:py-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

/* ============================================================================
 * DashboardPageHeader
 * Header halaman bersih tanpa badge dekoratif berlebihan.
 * ========================================================================== */
interface DashboardPageHeaderProps {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function DashboardPageHeader({
  title,
  description,
  actions,
  className,
}: DashboardPageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-3.5 @3xl:flex-row @3xl:items-end @3xl:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px] leading-tight">
          {title}
        </h1>
        {description ? (
          <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
            {description}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-2 @3xl:shrink-0">
          {actions}
        </div>
      ) : null}
    </header>
  );
}

/* ============================================================================
 * DashboardSurfaceCard
 * Kartu permukaan utama di atas bg-dashboard-surface (#f7f7f7 / #151617).
 * Memakai <article> semantik, rounded-2xl, tanpa shadow, border ultra-halus.
 * ========================================================================== */
interface DashboardSurfaceCardProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function DashboardSurfaceCard({
  title,
  description,
  action,
  footer,
  children,
  className,
  bodyClassName,
}: DashboardSurfaceCardProps) {
  return (
    <article
      className={cn(
        "@container flex flex-col rounded-2xl bg-card text-card-foreground border border-black/[0.04] dark:border-transparent p-5 sm:p-6",
        className,
      )}
    >
      {(title || description || action) && (
        <div className="flex flex-col gap-2 @sm:flex-row @sm:items-start @sm:justify-between pb-5">
          <div className="min-w-0 space-y-1">
            {title ? (
              <h2 className="text-base font-semibold tracking-tight text-foreground leading-snug">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      )}

      <div className={cn("flex-1 min-w-0", bodyClassName)}>{children}</div>

      {footer ? (
        <footer className="pt-4 mt-4 border-t border-border/50">
          {footer}
        </footer>
      ) : null}
    </article>
  );
}

/* ============================================================================
 * DashboardMetricCard
 * Kartu KPI bersih (Title Case, tabular-nums, opsional navigasi single-destination
 * tanpa ikon pelangi atau dekorasi tren palsu).
 * ========================================================================== */
export type MetricTone = "neutral" | "positive" | "warning";

export interface DashboardMetricCardProps {
  label: string;
  value: string | number;
  helper?: string;
  badgeText?: string;
  badgeTone?: MetricTone;
  href?: string;
  hrefLabel?: string;
  className?: string;
}

const badgeToneClasses: Record<MetricTone, string> = {
  neutral:
    "bg-dashboard-surface text-foreground/75 dark:bg-muted dark:text-foreground/80",
  positive:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  warning:
    "bg-amber-500/12 text-amber-700 dark:text-amber-400",
};

export function DashboardMetricCard({
  label,
  value,
  helper,
  badgeText,
  badgeTone = "neutral",
  href,
  hrefLabel,
  className,
}: DashboardMetricCardProps) {
  const cardBody = (
    <article
      className={cn(
        "@container group relative flex h-full flex-col justify-between rounded-2xl bg-card p-5 sm:p-6 text-card-foreground border border-black/[0.04] dark:border-transparent transition-colors",
        href &&
          "hover:border-primary/35 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[13.5px] font-medium text-muted-foreground leading-snug">
          {label}
        </h3>
        {href ? (
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground dark:bg-muted/80"
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        ) : null}
      </div>

      <div className="mt-4 text-3xl font-semibold tracking-tight tabular-nums text-foreground sm:text-[34px] leading-none">
        {value}
      </div>

      {(badgeText || helper) && (
        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground min-w-0">
          {badgeText ? (
            <span
              className={cn(
                "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium tabular-nums",
                badgeToneClasses[badgeTone],
              )}
            >
              {badgeText}
            </span>
          ) : null}
          {helper ? <span className="truncate">{helper}</span> : null}
        </div>
      )}
    </article>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={hrefLabel || `${label}: ${value}`}
        className="block h-full rounded-2xl focus-visible:outline-none"
      >
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}

export function DashboardMetricCardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl bg-card p-5 sm:p-6 border border-black/[0.04] dark:border-transparent space-y-4"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-4 w-40" />
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
 * DashboardTabsList, DashboardTabsTrigger & DashboardTabCount
 * Floating pill tab bar 1 baris yang konsisten di seluruh dashboard:
 * tanpa ikon, cukup label + opsional kdb/angka total, tanpa glitch animasi.
 * ========================================================================== */
export function DashboardTabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsList>) {
  return (
    <TabsList
      className={cn(
        "dashboard-tabs-list inline-flex h-auto max-w-full flex-nowrap items-center justify-start gap-1 overflow-x-auto rounded-full border border-black/[0.04] bg-card p-1.5 dark:border-transparent no-scrollbar",
        className,
      )}
      {...props}
    />
  );
}

export function DashboardTabsTrigger({
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof TabsTrigger>) {
  return (
    <TabsTrigger
      onClick={(e) => {
        e.currentTarget.scrollIntoView({
          block: "nearest",
          inline: "nearest",
          behavior: "smooth",
        });
        onClick?.(e);
      }}
      className={cn(
        "group/tab inline-flex shrink-0 items-center gap-2 rounded-full bg-transparent px-4 py-2 text-[13.5px] font-medium text-muted-foreground shadow-none transition-colors duration-150 hover:text-foreground",
        "data-[active]:bg-primary data-[active]:text-primary-foreground data-[active]:shadow-none",
        "aria-[selected=true]:bg-primary aria-[selected=true]:text-primary-foreground aria-[selected=true]:shadow-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 cursor-pointer",
        className,
      )}
      {...props}
    />
  );
}

export function DashboardTabCount({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-dashboard-surface px-1.5 font-mono text-[11px] font-semibold tabular-nums text-muted-foreground transition-colors",
        "group-data-[active]/tab:bg-primary-foreground/20 group-data-[active]/tab:text-primary-foreground",
        "group-aria-[selected=true]/tab:bg-primary-foreground/20 group-aria-[selected=true]/tab:text-primary-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ============================================================================
 * Shared field styles untuk form di dalam kartu/drawer/modal dashboard.
 * Surface recessed tanpa border di light maupun dark mode (tonal layering).
 * ========================================================================== */
export const dashboardInputClass =
  "h-10 rounded-xl border-transparent bg-dashboard-surface px-3.5 text-[13.5px] placeholder:text-muted-foreground/75 focus-visible:border-primary/40 focus-visible:bg-card focus-visible:ring-0 aria-invalid:border-destructive/60 dark:border-transparent dark:bg-dashboard-surface dark:focus-visible:border-primary/50 dark:focus-visible:bg-card";

export const dashboardSelectTriggerClass =
  "h-10 rounded-xl border-transparent bg-dashboard-surface px-3.5 text-[13.5px] hover:bg-muted/70 dark:border-transparent dark:bg-dashboard-surface dark:hover:bg-muted/70";

export const dashboardGhostButtonClass =
  "h-10 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground hover:bg-muted dark:bg-dashboard-surface dark:hover:bg-muted cursor-pointer";

export const dashboardPrimaryButtonClass =
  "h-10 gap-1.5 rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer";
