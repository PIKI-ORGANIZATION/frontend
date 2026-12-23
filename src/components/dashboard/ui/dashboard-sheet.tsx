"use client";

import React, { useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Menghasilkan penghitung sesi yang bertambah setiap kali sheet dibuka.
 * Dipakai sebagai bagian dari `key` agar form di dalam sheet di-reset ketika
 * dibuka ulang, namun tetap terpasang selama animasi keluar berlangsung.
 */
export function useSheetSession(open: boolean) {
  const [session, setSession] = useState(0);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setSession((s) => s + 1);
  }

  return session;
}

/* ============================================================================
 * DashboardDetailSheet
 * Slide-over drawer kanan reusable untuk inspeksi detail data admin
 * (Pendaftar, Anggota, Pengurus, dll.) dengan animasi slide penuh via
 * motion/react (tanpa fade pada panel), tepi tajam (tanpa rounded),
 * sticky header, body scroll overscroll-contain, dan opsional sticky footer.
 * ========================================================================== */
interface DashboardDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  size?: "md" | "lg";
}

const sizeClasses: Record<"md" | "lg", string> = {
  md: "w-full max-w-[94vw] sm:max-w-[580px]",
  lg: "w-full max-w-[96vw] sm:max-w-[700px] lg:max-w-[740px]",
};

export function DashboardDetailSheet({
  open,
  onOpenChange,
  title,
  description,
  headerExtra,
  footer,
  children,
  size = "md",
}: DashboardDetailSheetProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal keepMounted>
        <AnimatePresence>
          {open && (
            <DialogPrimitive.Backdrop
              key="dashboard-sheet-backdrop"
              render={
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.24,
                    ease: "easeOut",
                  }}
                />
              }
              className="fixed inset-0 z-50 bg-black/25 dark:bg-black/50 supports-backdrop-filter:backdrop-blur-[2px]"
            />
          )}
          {open && (
            <DialogPrimitive.Popup
              key="dashboard-sheet-panel"
              render={
                <motion.div
                  initial={prefersReducedMotion ? false : { x: "100%" }}
                  animate={{ x: 0 }}
                  exit={prefersReducedMotion ? undefined : { x: "100%" }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.32,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              }
              className={cn(
                "fixed inset-y-0 right-0 z-50 flex h-full flex-col gap-0 rounded-none border-l border-border/70 bg-card p-0 text-sm text-card-foreground shadow-none outline-none overflow-hidden",
                sizeClasses[size],
              )}
            >
              {/* Sticky Header */}
              <header className="shrink-0 border-b border-border/50 px-5 py-4 sm:px-6 sm:py-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <DialogPrimitive.Title className="text-lg font-semibold tracking-tight text-foreground leading-snug">
                      {title}
                    </DialogPrimitive.Title>
                    {description ? (
                      <DialogPrimitive.Description className="text-[13px] text-muted-foreground leading-relaxed">
                        {description}
                      </DialogPrimitive.Description>
                    ) : null}
                  </div>
                  <DialogPrimitive.Close
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Tutup panel"
                        className="h-8 w-8 shrink-0 rounded-full bg-dashboard-surface text-muted-foreground hover:bg-muted hover:text-foreground dark:bg-muted/70 cursor-pointer"
                      />
                    }
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </DialogPrimitive.Close>
                </div>

                {headerExtra ? (
                  <div className="mt-4">{headerExtra}</div>
                ) : null}
              </header>

              {/* Scrollable Body (overscroll-contain + data-lenis-prevent) */}
              <div
                data-lenis-prevent
                className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6"
              >
                {children}
              </div>

              {/* Optional Sticky Footer */}
              {footer ? (
                <div className="shrink-0 border-t border-border/50 bg-card px-5 py-4 sm:px-6">
                  {footer}
                </div>
              ) : null}
            </DialogPrimitive.Popup>
          )}
        </AnimatePresence>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* ============================================================================
 * DetailSection & DetailField
 * Blok metadata bersih tanpa ikon kotak pelangi berulang.
 * ========================================================================== */
interface DetailSectionProps {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function DetailSection({
  title,
  action,
  children,
  className,
}: DetailSectionProps) {
  return (
    <section className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </h3>
        {action}
      </div>
      <div className="rounded-2xl bg-dashboard-surface/75 p-4 sm:p-5 dark:bg-muted/35">
        {children}
      </div>
    </section>
  );
}

interface DetailFieldProps {
  label: string;
  value?: React.ReactNode;
  mono?: boolean;
  className?: string;
}

export function DetailField({
  label,
  value,
  mono = false,
  className,
}: DetailFieldProps) {
  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "text-[13.5px] font-medium text-foreground break-words leading-snug",
          mono && "font-mono text-[13px] tabular-nums",
        )}
      >
        {value || "-"}
      </dd>
    </div>
  );
}

/* ============================================================================
 * StatusDotPill
 * Pill status konsisten di seluruh tabel dan detail panel admin.
 * ========================================================================== */
export type StatusPillTone =
  | "neutral"
  | "positive"
  | "warning"
  | "danger"
  | "info";

const pillToneStyles: Record<StatusPillTone, { wrap: string; dot: string }> = {
  neutral: {
    wrap: "bg-dashboard-surface text-foreground/80 dark:bg-muted",
    dot: "bg-muted-foreground",
  },
  positive: {
    wrap: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  warning: {
    wrap: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  danger: {
    wrap: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
    dot: "bg-rose-500",
  },
  info: {
    wrap: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    dot: "bg-blue-500",
  },
};

export function StatusDotPill({
  label,
  tone = "neutral",
  className,
}: {
  label: string;
  tone?: StatusPillTone;
  className?: string;
}) {
  const styles = pillToneStyles[tone];
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        styles.wrap,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full shrink-0", styles.dot)}
      />
      {label}
    </span>
  );
}
