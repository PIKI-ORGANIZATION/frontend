"use client";

import React from "react";
import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FormStepItem {
  id: string;
  label: string;
  description?: string;
}

interface FormStepperProps {
  steps: readonly FormStepItem[];
  currentStep: number;
  completedSteps?: ReadonlySet<number>;
  errorSteps?: ReadonlySet<number>;
  onStepClick?: (index: number) => void;
  canClickStep?: (index: number) => boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Stepper progres segmented-rail reusable untuk multi-step wizard drawer & formulir.
 * Memakai semantik `<nav><ol>` + `aria-current="step"` sesuai Modern Web Guidance.
 */
export function FormStepper({
  steps,
  currentStep,
  completedSteps,
  errorSteps,
  onStepClick,
  canClickStep,
  ariaLabel = "Tahapan formulir",
  className,
}: FormStepperProps) {
  const gridColsClass =
    steps.length === 2
      ? "grid-cols-2"
      : steps.length === 4
        ? "grid-cols-2 sm:grid-cols-4"
        : "grid-cols-3";

  const progressPct =
    steps.length > 0
      ? Math.min(100, Math.round(((currentStep + 1) / steps.length) * 100))
      : 0;

  return (
    <nav aria-label={ariaLabel} className={cn("w-full space-y-2", className)}>
      <div className="rounded-xl bg-dashboard-surface p-1 dark:bg-dashboard-surface">
        <ol className={cn("grid gap-1", gridColsClass)}>
          {steps.map((step, index) => {
            const isCurrent = index === currentStep;
            const isCompleted = completedSteps?.has(index) ?? false;
            const hasError = errorSteps?.has(index) ?? false;
            const isClickable =
              Boolean(onStepClick) &&
              (canClickStep ? canClickStep(index) : index !== currentStep);

            const indicator = hasError ? (
              <span
                className="flex size-5 shrink-0 items-center justify-center rounded-md bg-destructive/15 text-destructive"
                aria-hidden="true"
              >
                <AlertCircle className="size-3.5" />
              </span>
            ) : isCompleted && !isCurrent ? (
              <span
                className="flex size-5 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              >
                <Check className="size-3" strokeWidth={2.5} />
              </span>
            ) : (
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold tabular-nums transition-colors",
                  isCurrent
                    ? "bg-primary text-primary-foreground"
                    : "bg-card/80 text-foreground/65 dark:bg-white/[0.08] dark:text-foreground/70",
                )}
                aria-hidden="true"
              >
                {index + 1}
              </span>
            );

            const content = (
              <>
                {indicator}
                <span className="min-w-0 truncate text-xs">{step.label}</span>
              </>
            );

            const itemClassName = cn(
              "flex min-h-10 sm:min-h-9 w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors",
              isCurrent
                ? "bg-card font-semibold text-foreground shadow-xs ring-1 ring-black/[0.04] dark:bg-card dark:ring-white/[0.08]"
                : hasError
                  ? "bg-destructive/10 font-medium text-destructive"
                  : isCompleted
                    ? "font-medium text-foreground/85"
                    : "font-medium text-foreground/60",
              isClickable &&
                !isCurrent &&
                "cursor-pointer hover:bg-card/65 hover:text-foreground",
              !isClickable && !isCurrent && "cursor-default",
            );

            return (
              <li
                key={step.id}
                aria-current={isCurrent ? "step" : undefined}
                className="min-w-0"
              >
                {isClickable ? (
                  <button
                    type="button"
                    onClick={() => onStepClick?.(index)}
                    className={cn(
                      itemClassName,
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    )}
                  >
                    {content}
                  </button>
                ) : (
                  <div className={itemClassName}>{content}</div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div
        aria-hidden="true"
        className="h-0.5 w-full overflow-hidden rounded-full bg-dashboard-surface"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-blue-400"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </nav>
  );
}
