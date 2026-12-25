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
 * Animasi slide-in / slide-out persis seperti CurvedMenu pada navigasi publik:
 * - Panel masuk dari `calc(100% + 100px)` ke `0%` (0.8s, ease `[0.76, 0, 0.24, 1]`)
 * - Panel keluar dari `0%` ke `calc(100% + 100px)` (0.8s, ease `[0.76, 0, 0.24, 1]`)
 */
const DRAWER_SLIDE_ANIMATION: Variants = {
  initial: { x: "calc(100% + 100px)" },
  enter: {
    x: "0%",
    transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] },
  },
  exit: {
    x: "calc(100% + 100px)",
    transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] },
  },
};

const REDUCED_SLIDE_ANIMATION: Variants = {
  initial: { x: 0, opacity: 0 },
  enter: { x: 0, opacity: 1, transition: { duration: 0.01 } },
  exit: { x: 0, opacity: 0, transition: { duration: 0.01 } },
};

/**
 * Kurva SVG elastis di tepi kiri drawer — identik dengan `<Curve />` di `curved-menu.tsx`.
 * Mengikuti token `fill-card` agar menyatu mulus di light mode maupun dark mode.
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
      transition: { duration: 1, ease: [0.76, 0, 0.24, 1] },
    },
    exit: {
      d: initialPath,
      transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] },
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
 * DashboardDetailSheet
 * Slide-over drawer kanan reusable untuk seluruh halaman admin dashboard
 * dengan animasi curved slide open & close yang identik dengan CurvedMenu
 * navigasi publik, sticky header, body scroll overscroll-contain, dan
 * opsional sticky footer.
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

  // Kunci scroll latar belakang saat drawer terbuka + kembalikan fokus saat tutup
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      panelRef.current?.focus({ preventScroll: true });
    }, 50);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  // Tutup dengan tombol Escape (abaikan jika ada dialog/popover bersarang di atas drawer)
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const hasNestedOverlay = document.querySelector(
        '[data-slot="dialog-content"], [data-slot="alert-dialog-content"], [data-slot="popover-content"], [data-slot="select-content"], [data-slot="dropdown-menu-content"]',
      );
      if (hasNestedOverlay) return;
      onOpenChange(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  if (!isClient) return null;

  return createPortal(
    <>
      {/* Overlay Backdrop — identik dengan CurvedMenu */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="dashboard-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.45,
              ease: [0.76, 0, 0.24, 1],
            }}
            onClick={() => onOpenChange(false)}
            aria-hidden="true"
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm overscroll-contain"
          />
        )}
      </AnimatePresence>

      {/* Curved Slide-Over Panel — identik dengan CurvedMenu */}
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
              "fixed inset-y-0 right-0 z-[45] flex h-[100dvh] flex-col rounded-none bg-card p-0 text-sm text-card-foreground shadow-2xl outline-none overscroll-contain",
              sizeClasses[size],
            )}
          >
            {/* Kontainer dalam dengan overflow-hidden agar isi terklip rapi tanpa memotong SVG curve di kiri */}
            <div className="relative z-10 flex h-full w-full flex-col overflow-hidden bg-card">
              {/* Sticky Header */}
              <header className="shrink-0 border-b border-border/50 px-5 py-4 sm:px-6 sm:py-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <h2
                      id={titleId}
                      className="text-lg font-semibold leading-snug tracking-tight text-foreground"
                    >
                      {title}
                    </h2>
                    {description ? (
                      <p
                        id={descriptionId}
                        className="text-[13px] leading-relaxed text-muted-foreground"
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
                    className="h-8 w-8 shrink-0 cursor-pointer rounded-full bg-dashboard-surface text-muted-foreground hover:bg-muted hover:text-foreground dark:bg-muted/70"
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
                <div className="shrink-0 border-t border-border/50 bg-card px-5 py-4 sm:px-6">
                  {footer}
                </div>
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
      <div className="rounded-2xl bg-dashboard-surface/80 p-4 sm:p-5">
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
