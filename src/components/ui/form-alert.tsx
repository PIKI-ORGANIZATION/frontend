"use client";

import * as React from "react";
import { AlertCircle, AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FormAlertVariant = "error" | "warning" | "info";

interface FormAlertProps {
  variant?: FormAlertVariant;
  title?: string;
  message: string;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_STYLES: Record<
  FormAlertVariant,
  {
    container: string;
    icon: React.ElementType;
    iconClass: string;
    titleClass: string;
  }
> = {
  error: {
    container:
      "border-destructive/30 bg-destructive/[0.06] text-destructive dark:border-destructive/40 dark:bg-destructive/15",
    icon: AlertCircle,
    iconClass: "text-destructive",
    titleClass: "text-destructive",
  },
  warning: {
    container:
      "border-amber-500/35 bg-amber-500/10 text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200",
    icon: AlertTriangle,
    iconClass: "text-amber-600 dark:text-amber-400",
    titleClass: "text-amber-950 dark:text-amber-100",
  },
  info: {
    container:
      "border-primary/30 bg-primary/[0.06] text-foreground dark:border-primary/40 dark:bg-primary/15",
    icon: Info,
    iconClass: "text-primary",
    titleClass: "text-foreground",
  },
};

/**
 * Inline alert modern & aksesibel untuk umpan balik error/warning/info pada form.
 * Menggunakan role="alert" (error/warning) atau role="status" (info) serta penanda non-warna.
 */
export const FormAlert = React.forwardRef<HTMLDivElement, FormAlertProps>(
  ({ variant = "error", title, message, onDismiss, className }, ref) => {
    const style = VARIANT_STYLES[variant];
    const Icon = style.icon;

    return (
      <div
        ref={ref}
        role={variant === "info" ? "status" : "alert"}
        aria-live={variant === "info" ? "polite" : "assertive"}
        tabIndex={-1}
        className={cn(
          "flex items-start gap-3 rounded-lg border px-3.5 py-3 text-sm outline-none transition-opacity duration-200 animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none",
          style.container,
          className,
        )}
      >
        <Icon
          className={cn("mt-0.5 size-4 shrink-0", style.iconClass)}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          {title && (
            <p className={cn("text-[13px] font-semibold leading-snug", style.titleClass)}>
              {title}
            </p>
          )}
          <p className="text-[13px] leading-relaxed opacity-95">{message}</p>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup pemberitahuan"
            className="shrink-0 cursor-pointer rounded-sm p-0.5 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  },
);
FormAlert.displayName = "FormAlert";
