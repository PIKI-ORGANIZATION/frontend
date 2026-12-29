"use client";

import React, {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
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

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

/**
 * Animasi slide-in / slide-out dengan kurva elastis khas PIKI:
 * Durasi dibuat sigap (0.5s masuk / 0.42s keluar) agar responsif untuk alur kerja CMS harian.
 */
const DRAWER_SLIDE_ANIMATION: Variants = {
  initial: { x: "calc(100% + 100px)" },
  enter: {
    x: "0%",
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    x: "calc(100% + 100px)",
    transition: { duration: 0.42, ease: [0.4, 0, 0.2, 1] },
  },
};

const REDUCED_SLIDE_ANIMATION: Variants = {
  initial: { x: 0, opacity: 0 },
  enter: { x: 0, opacity: 1, transition: { duration: 0.01 } },
  exit: { x: 0, opacity: 0, transition: { duration: 0.01 } },
};

const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not(:disabled):not([tabindex="-1"])',
  'input:not(:disabled):not([type="hidden"]):not([tabindex="-1"])',
  'select:not(:disabled):not([tabindex="-1"])',
  'textarea:not(:disabled):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const NESTED_OVERLAY_SELECTOR =
  '[data-slot="dialog-content"], [data-slot="alert-dialog-content"], [data-slot="popover-content"], [data-slot="select-content"], [data-slot="dropdown-menu-content"]';

/**
 * Kurva SVG elastis di tepi kiri drawer, menyatu dengan token `fill-card`
 * pada mode terang maupun mode gelap.
 */
function DrawerCurve() {
  const [windowHeight, setWindowHeight] = useState(() =>
    typeof window !== "undefined" ? window.innerHeight : 0,
  );

  useEffect(() => {
    const handleResize = () => setWindowHeight(window.innerHeight);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!windowHeight) return null;

  const initialPath = `M100 0 L200 0 L200 ${windowHeight} L100 ${windowHeight} Q-100 ${windowHeight / 2} 100 0`;
  const targetPath = `M100 0 L200 0 L200 ${windowHeight} L100 ${windowHeight} Q100 ${windowHeight / 2} 100 0`;

  const curveVariants: Variants = {
    initial: { d: initialPath },
    enter: {
      d: targetPath,
      transition: { duration: 0.62, ease: [0.22, 1, 0.36, 1] },
    },
    exit: {
      d: initialPath,
      transition: { duration: 0.42, ease: [0.4, 0, 0.2, 1] },
    },
  };

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute top-0 -left-[99px] h-full w-[100px] stroke-none fill-card"
    >
      <motion.path
        variants={curveVariants}
        initial="initial"
        animate="enter"
        exit="exit"
      />
    </svg>
  );
}

/* ============================================================================
 * Token Tombol Aksi Drawer
 * Radius rounded-xl selaras dengan input, select, dan stepper di dalam drawer.
 * Target sentuh minimal 44px di mobile (min-h-11) dan 40px di desktop.
 * ========================================================================== */
export const drawerGhostButtonClass =
  "min-h-11 sm:min-h-10 gap-1.5 rounded-xl bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-dashboard-surface dark:hover:bg-muted cursor-pointer";

export const drawerPrimaryButtonClass =
  "min-h-11 sm:min-h-10 gap-1.5 rounded-xl bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer";

export const drawerDestructiveButtonClass =
  "min-h-11 sm:min-h-10 gap-1.5 rounded-xl px-4 text-[13.5px] font-medium text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer";

export const drawerDestructiveSolidButtonClass =
  "min-h-11 sm:min-h-10 gap-1.5 rounded-xl bg-destructive px-5 text-[13.5px] font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer";

/* ============================================================================
 * DashboardDetailSheet
 * Slide-over drawer kanan reusable untuk seluruh halaman admin dashboard
 * dengan animasi curved slide, focus trap keyboard, scroll containment tanpa
 * pergeseran layout scrollbar, sticky header, dan opsional sticky footer.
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
  const isClient = useIsClient();
  const prefersReducedMotion = useReducedMotion();
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Fokus awal & pengembalian fokus ke elemen pemicu saat drawer ditutup.
  // Scroll containment ditangani via overscroll-behavior + backdrop wheel guard
  // tanpa memutasi overflow pada body/html agar scrollbar tidak melompat.
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const autoFocusEl = panel.querySelector<HTMLElement>("[autofocus]");
      if (autoFocusEl) {
        autoFocusEl.focus({ preventScroll: true });
      } else {
        panel.focus({ preventScroll: true });
      }
    }, 50);

    return () => {
      window.clearTimeout(focusTimer);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  // Tutup dengan Escape + Focus Trap untuk Tab / Shift+Tab di dalam panel
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const hasNestedOverlay = Boolean(
        document.querySelector(NESTED_OVERLAY_SELECTOR),
      );
      if (hasNestedOverlay) return;

      if (event.key === "Escape" && !event.defaultPrevented) {
        onOpenChange(false);
        return;
      }

      if (event.key === "Tab") {
        const panel = panelRef.current;
        if (!panel) return;

        const focusables = Array.from(
          panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          event.preventDefault();
          panel.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!panel.contains(active)) {
          event.preventDefault();
          first.focus();
          return;
        }

        if (event.shiftKey && (active === first || active === panel)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  if (!isClient) return null;

  return createPortal(
    <>
      {/* Overlay Backdrop dengan scroll containment */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="dashboard-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.35,
              ease: [0.22, 1, 0.36, 1],
            }}
            onClick={() => onOpenChange(false)}
            onWheel={(e) => e.preventDefault()}
            aria-hidden="true"
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            className="fixed inset-0 z-40 overflow-hidden bg-black/35 backdrop-blur-[2px] overscroll-contain dark:bg-black/55"
          />
        )}
      </AnimatePresence>

      {/* Curved Slide-Over Panel */}
      <AnimatePresence mode="wait">
        {open && (
          <motion.div
            key="dashboard-sheet-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            tabIndex={-1}
            variants={
              prefersReducedMotion
                ? REDUCED_SLIDE_ANIMATION
                : DRAWER_SLIDE_ANIMATION
            }
            initial="initial"
            animate="enter"
            exit="exit"
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            className={cn(
              "fixed inset-y-0 right-0 z-[45] flex flex-col rounded-none bg-card p-0 text-sm text-card-foreground shadow-[-16px_0_48px_-16px_rgba(15,23,42,0.18)] outline-none overscroll-contain dark:shadow-[-20px_0_56px_-16px_rgba(0,0,0,0.55)]",
              sizeClasses[size],
            )}
          >
            {/* Kontainer dalam dengan overflow-hidden agar isi terklip rapi tanpa memotong SVG curve di kiri */}
            <div className="relative z-10 flex h-full w-full flex-col overflow-hidden bg-card">
              {/* Sticky Header */}
              <header className="shrink-0 border-b border-border/45 bg-card px-5 py-4 sm:px-6 sm:py-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <h2
                      id={titleId}
                      className="text-[17px] font-semibold leading-snug tracking-tight text-foreground sm:text-lg"
                    >
                      {title}
                    </h2>
                    {description ? (
                      <p
                        id={descriptionId}
                        className="text-[13px] leading-relaxed text-foreground/65"
                      >
                        {description}
                      </p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onOpenChange(false)}
                    aria-label="Tutup panel"
                    className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 sm:h-9 sm:w-9 shrink-0 cursor-pointer rounded-xl bg-dashboard-surface text-foreground/70 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-dashboard-surface"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>

                {headerExtra ? <div className="mt-4">{headerExtra}</div> : null}
              </header>

              {/* Scrollable Body (overscroll-contain + data-lenis-prevent) */}
              <div
                data-lenis-prevent
                data-lenis-prevent-wheel
                data-lenis-prevent-touch
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6"
              >
                {children}
              </div>

              {/* Optional Sticky Footer */}
              {footer ? (
                <footer className="shrink-0 border-t border-border/45 bg-card px-5 py-3.5 sm:px-6 sm:py-4">
                  {footer}
                </footer>
              ) : null}
            </div>

            {/* Kurva SVG elastis di tepi kiri drawer */}
            {!prefersReducedMotion ? <DrawerCurve /> : null}
          </motion.div>
        )}
      </AnimatePresence>
    </>,
    document.body,
  );
}

/* ============================================================================
 * DetailSection & DetailField
 * Blok metadata bersih dengan kontras WCAG AA di mode terang dan gelap.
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
    <section className={cn("space-y-2.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-foreground/65">
          {title}
        </h3>
        {action}
      </div>
      <div className="rounded-2xl bg-dashboard-surface/75 p-4 sm:p-5 dark:bg-dashboard-surface">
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
      <dt className="text-xs font-medium text-foreground/65">{label}</dt>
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
